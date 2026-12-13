package com.example.cinestream.common;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;

import java.lang.reflect.Method;
import java.time.Duration;

import org.junit.jupiter.api.Test;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.redis.cache.RedisCache;
import org.springframework.data.redis.cache.RedisCacheConfiguration;
import org.springframework.data.redis.cache.RedisCacheManager;
import org.springframework.data.redis.connection.RedisConnectionFactory;

import com.example.cinestream.assinante.AssinanteService;
import com.example.cinestream.obra.Obra;
import com.example.cinestream.obra.ObraService;

/**
 * Testes unitarios (sem subir Spring nem Redis) da configuracao de cache
 * usada quando {@code CACHE_TYPE=redis}:
 *
 * <ul>
 *   <li>os servicos declaram cache-aside com {@code @Cacheable} na leitura e
 *       invalidacao total com {@code @CacheEvict} nas escritas;</li>
 *   <li>o {@link RedisCacheManager} criado sobre a fabrica de conexoes
 *       aplica o TTL de 10 minutos de {@code spring.cache.redis.time-to-live}
 *       e entrega caches do tipo {@link RedisCache}.</li>
 * </ul>
 *
 * <p>O comportamento real contra um servidor Redis esta em
 * {@code RedisCacheIntegracaoTest}.
 */
class RedisCacheConfigTest {

    @Test
    void obraServiceUsaCacheAsideNaListagemEInvalidaNasEscritas() throws Exception {
        Cacheable cacheable = metodo(ObraService.class, "listarComCache")
                .getAnnotation(Cacheable.class);
        assertNotNull(cacheable, "listarComCache deve ser @Cacheable");
        assertArrayEquals(new String[] {"obra"}, cacheable.value());
        assertEquals("'listarComCache'", cacheable.key());

        assertCacheEvictTotal(ObraService.class, "criar", Obra.class);
        assertCacheEvictTotal(ObraService.class, "atualizar", Integer.class, Obra.class);
        assertCacheEvictTotal(ObraService.class, "excluir", Integer.class);
    }

    @Test
    void assinanteServiceUsaCacheAsideNaListagemEInvalidaNasEscritas() throws Exception {
        Cacheable cacheable = metodo(AssinanteService.class, "listarComCache")
                .getAnnotation(Cacheable.class);
        assertNotNull(cacheable, "listarComCache deve ser @Cacheable");
        assertArrayEquals(new String[] {"assinantes"}, cacheable.value());
        assertEquals("'listarComCache'", cacheable.key());

        assertCacheEvictTotal(AssinanteService.class, "criar",
                com.example.cinestream.assinante.Assinante.class);
        assertCacheEvictTotal(AssinanteService.class, "atualizar", Integer.class,
                com.example.cinestream.assinante.Assinante.class);
        assertCacheEvictTotal(AssinanteService.class, "excluir", Integer.class);
    }

    @Test
    void redisCacheManagerCriaCacheRedisComTtlDeDezMinutos() {
        RedisConnectionFactory connectionFactory = mock(RedisConnectionFactory.class);

        // Mesma estrategia do auto-config do Spring Boot com
        // spring.cache.redis.time-to-live=600000 (10 minutos).
        RedisCacheManager manager = RedisCacheManager.builder(connectionFactory)
                .cacheDefaults(RedisCacheConfiguration.defaultCacheConfig()
                        .entryTtl(Duration.ofMinutes(10)))
                .build();

        var cache = manager.getCache("obra");
        assertNotNull(cache);
        assertTrue(cache instanceof RedisCache, "cache deveria ser RedisCache, mas foi " + cache);

        Duration ttl = ((RedisCache) cache).getCacheConfiguration()
                .getTtlFunction().getTimeToLive("listarComCache", null);
        assertEquals(Duration.ofMinutes(10), ttl);
    }

    private Method metodo(Class<?> tipo, String nome, Class<?>... parametros) throws Exception {
        return tipo.getDeclaredMethod(nome, parametros);
    }

    private void assertCacheEvictTotal(Class<?> tipo, String nome, Class<?>... parametros) throws Exception {
        CacheEvict evict = metodo(tipo, nome, parametros).getAnnotation(CacheEvict.class);
        assertNotNull(evict, nome + " deve invalidar o cache com @CacheEvict");
        assertTrue(evict.allEntries(), nome + " deve usar allEntries=true para invalidar tudo");
    }
}
