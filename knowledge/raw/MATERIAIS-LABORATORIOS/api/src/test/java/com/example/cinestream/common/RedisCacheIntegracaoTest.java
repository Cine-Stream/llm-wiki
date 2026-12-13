package com.example.cinestream.common;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

import java.net.InetSocketAddress;
import java.net.Socket;
import java.time.Duration;
import java.util.List;
import java.util.Set;
import java.util.concurrent.TimeUnit;
import java.util.function.Supplier;

import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.cache.CacheManager;
import org.springframework.data.redis.cache.RedisCache;
import org.springframework.data.redis.cache.RedisCacheManager;
import org.springframework.data.redis.core.StringRedisTemplate;

import com.example.cinestream.obra.Obra;
import com.example.cinestream.obra.ObraRepository;
import com.example.cinestream.obra.ObraResponse;
import com.example.cinestream.obra.ObraService;

/**
 * Teste de integracao do cache com Redis real (cache-aside em ObraService).
 *
 * <p>Requer um Redis acessivel em {@code localhost:6379}, por exemplo:
 * <pre>
 * docker run -d --name cinestream-redis-test -p 6379:6379 redis:7-alpine
 * </pre>
 * Sem Redis o teste e abortado (nao falha), para nao quebrar ambientes sem
 * o servidor. Com Redis, comprova que:
 *
 * <ul>
 *   <li>a listagem e gravada no servidor com a chave do cache e TTL;</li>
 *   <li>a segunda leitura vem do Redis, ignorando alteracao feita direto
 *       no banco por fora do servico;</li>
 *   <li>criar/atualizar/excluir pelo servico invalidam o cache
 *       ({@code @CacheEvict allEntries=true}).</li>
 * </ul>
 *
 * <p>Observacao: no Spring Data Redis atual o {@code clear} do cache pode
 * ser assincrono/deferred, entao as verificacoes pos-invalidacao aguardam
 * ate a mudanca aparecer (com timeout) em vez de supor efeito instantaneo.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:obra-redis;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.open-in-view=false",
        "spring.cache.type=redis",
        "spring.cache.redis.time-to-live=600000",
        "spring.data.redis.host=localhost",
        "spring.data.redis.port=6379",
        "app.data-seeder.enabled=false"
})
class RedisCacheIntegracaoTest {

    private static final String CHAVE_LISTAGEM = "obra::listarComCache";

    @Autowired
    private ObraService obraService;

    @Autowired
    private ObraRepository obraRepository;

    @Autowired
    private CacheManager cacheManager;

    @Autowired
    private StringRedisTemplate redisTemplate;

    @BeforeAll
    static void verificarRedisDisponivel() {
        assumeTrue(redisAcessivel(),
                "Redis nao acessivel em localhost:6379. Suba com: "
                        + "docker run -d --name cinestream-redis-test -p 6379:6379 redis:7-alpine");
    }

    @BeforeEach
    void limparEstado() {
        // Limpeza sincrona das chaves fisicas: nao depende do clear
        // assincrono do RedisCache terminar entre um teste e outro.
        Set<String> chaves = redisTemplate.keys("*");
        if (!chaves.isEmpty()) {
            redisTemplate.delete(chaves);
        }
        aguardarAte(() -> {
            Set<String> restantes = redisTemplate.keys("*");
            return restantes == null || restantes.isEmpty();
        }, "todas as chaves do Redis deveriam ter sido removidas");
        obraRepository.deleteAll();
    }

    @Test
    void cacheManagerEhRedisQuandoTipoRedis() {
        assertTrue(cacheManager instanceof RedisCacheManager,
                "com spring.cache.type=redis o CacheManager deve ser RedisCacheManager, mas foi "
                        + cacheManager.getClass().getSimpleName());
        assertTrue(cacheManager.getCache("obra") instanceof RedisCache);
    }

    @Test
    void segundaLeituraVemDoRedisECriarInvalidaOCache() {
        obraRepository.save(obra("Obra Um"));

        List<ObraResponse> primeiraLeitura = obraService.listarComCache();
        assertEquals(1, primeiraLeitura.size());

        // A chave fisica existe no Redis, com valor e TTL dentro do limite.
        aguardarAte(() -> Boolean.TRUE.equals(redisTemplate.hasKey(CHAVE_LISTAGEM)),
                "listarComCache deveria gravar a chave no Redis");
        assertNotNull(redisTemplate.opsForValue().get(CHAVE_LISTAGEM),
                "listarComCache deveria gravar a chave no Redis");
        Long ttlSegundos = redisTemplate.getExpire(CHAVE_LISTAGEM, TimeUnit.SECONDS);
        assertNotNull(ttlSegundos);
        assertTrue(ttlSegundos > 0 && ttlSegundos <= 600,
                "TTL deveria estar entre 1s e 600s, mas foi " + ttlSegundos + "s");

        // Escrita direto no banco, por fora do servico, NAO invalida o cache:
        // a segunda leitura continua vindo do Redis com o dado antigo.
        obraRepository.save(obra("Obra Dois"));
        List<ObraResponse> segundaLeitura = obraService.listarComCache();
        assertEquals(1, segundaLeitura.size(),
                "segunda leitura deveria vir do cache do Redis, sem reler o banco");

        // Criar pelo servico invalida tudo (@CacheEvict): a proxima leitura
        // volta ao banco e enxerga as duas obras salvas pelo repositorio
        // mais a criada pelo servico.
        obraService.criar(obra("Obra Tres"));

        aguardarAte(() -> obraService.listarComCache().size() == 3,
                "criar pelo servico deveria invalidar o cache do Redis");
        List<ObraResponse> terceiraLeitura = obraService.listarComCache();
        assertEquals(3, terceiraLeitura.size());
        assertEquals(Set.of("Obra Um", "Obra Dois", "Obra Tres"),
                Set.copyOf(terceiraLeitura.stream().map(ObraResponse::titulo).toList()));
    }

    @Test
    void atualizarEExcluirPeloServicoInvalidamOCache() {
        Obra salva = obraRepository.save(obra("Titulo Antigo"));
        assertEquals("Titulo Antigo", obraService.listarComCache().get(0).titulo());

        Obra alterada = obra("Titulo Novo");
        alterada.setId(salva.getId());
        obraService.atualizar(salva.getId(), alterada);

        aguardarAte(() -> !obraService.listarComCache().isEmpty()
                        && "Titulo Novo".equals(obraService.listarComCache().get(0).titulo()),
                "atualizar pelo servico deveria invalidar o cache do Redis");
        assertEquals("Titulo Novo", obraService.listarComCache().get(0).titulo());

        // Repovoa o cache antes de excluir para provar a invalidacao de novo.
        aguardarAte(() -> Boolean.TRUE.equals(redisTemplate.hasKey(CHAVE_LISTAGEM)),
                "cache deveria estar repovoado antes de excluir");
        assertEquals(1, obraService.listarComCache().size());
        obraService.excluir(salva.getId());
        aguardarAte(() -> obraService.listarComCache().isEmpty(),
                "excluir pelo servico deveria invalidar o cache do Redis");
        assertEquals(0, obraService.listarComCache().size());
    }

    private void aguardarAte(Supplier<Boolean> condicao, String mensagem) {
        long limite = System.nanoTime() + Duration.ofSeconds(10).toNanos();
        boolean atendida = false;
        while (!atendida && System.nanoTime() < limite) {
            try {
                atendida = Boolean.TRUE.equals(condicao.get());
            } catch (RuntimeException e) {
                atendida = false;
            }
            if (!atendida) {
                try {
                    Thread.sleep(100);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    break;
                }
            }
        }
        assertTrue(atendida, mensagem);
    }

    private Obra obra(String titulo) {
        Obra obra = new Obra();
        obra.setTitulo(titulo);
        obra.setSinopse("Sinopse de " + titulo);
        obra.setAnoLancamento((short) 2024);
        obra.setIdadeMinimaRecomendada((short) 12);
        return obra;
    }

    private static boolean redisAcessivel() {
        try (Socket socket = new Socket()) {
            socket.connect(new InetSocketAddress("127.0.0.1", 6379),
                    (int) Duration.ofMillis(500).toMillis());
            return socket.isConnected();
        } catch (Exception e) {
            return false;
        }
    }
}
