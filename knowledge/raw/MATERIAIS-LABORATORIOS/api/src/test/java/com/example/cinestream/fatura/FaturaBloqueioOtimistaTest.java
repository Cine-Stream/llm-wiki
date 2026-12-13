package com.example.cinestream.fatura;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.fail;

import java.math.BigDecimal;
import java.time.LocalDate;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.example.cinestream.assinante.Assinante;
import com.example.cinestream.statuscobranca.StatusCobranca;
import com.example.cinestream.statuscobranca.StatusCobrancaDescricao;

import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.OptimisticLockException;
import jakarta.persistence.Version;

/**
 * Teste demonstrativo do bloqueio otimista COM {@code @Version} (Fatura).
 *
 * <p>Duas transacoes (dois {@link EntityManager}) leem a mesma fatura na
 * versao 0. A primeira grava e a versao sobe para 1. A segunda, trabalhando
 * sobre a copia obsoleta (versao 0), e rejeitada com
 * {@link OptimisticLockException}: a alteracao do usuario 1 e preservada e
 * nao ha "lost update" silencioso.
 *
 * <p>O {@code NOT_SUPPORTED} desliga a transacao do teste para cada
 * usuario controlar a propria transacao manualmente, como em duas
 * requisicoes distintas.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:fatura-otimista;DB_CLOSE_DELAY=-1",
        "spring.datasource.username=sa",
        "spring.datasource.password=",
        "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.open-in-view=false",
        "spring.cache.type=none",
        "app.data-seeder.enabled=false"
})
@Transactional(propagation = Propagation.NOT_SUPPORTED)
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class FaturaBloqueioOtimistaTest {

    @Autowired
    private EntityManagerFactory entityManagerFactory;

    private Integer faturaId;

    @BeforeEach
    void prepararFatura() {
        faturaId = persistirFatura(new BigDecimal("49.90"));
    }

    @AfterEach
    void limparBanco() {
        EntityManager em = entityManagerFactory.createEntityManager();
        try {
            em.getTransaction().begin();
            em.createQuery("delete from Fatura").executeUpdate();
            em.createQuery("delete from Assinante").executeUpdate();
            em.createQuery("delete from StatusCobranca").executeUpdate();
            em.getTransaction().commit();
        } catch (RuntimeException e) {
            rollbackSeAtiva(em);
            throw e;
        } finally {
            em.close();
        }
    }

    @Test
    void faturaPossuiCampoVersionado() {
        Version anotacao = assertAnotacaoVersion();
        assertNotNull(anotacao, "Fatura deve declarar @Version para ativar o bloqueio otimista");
    }

    @Test
    void segundoUsuarioComVersaoObsoletaTemEscritaRejeitada() {
        EntityManager usuario1 = entityManagerFactory.createEntityManager();
        EntityManager usuario2 = entityManagerFactory.createEntityManager();
        try {
            usuario1.getTransaction().begin();
            usuario2.getTransaction().begin();

            // Os dois leem a MESMA versao (0) antes de qualquer escrita.
            Fatura faturaUsuario1 = usuario1.find(Fatura.class, faturaId);
            Fatura faturaUsuario2 = usuario2.find(Fatura.class, faturaId);
            assertEquals(0, faturaUsuario1.getVersao());
            assertEquals(0, faturaUsuario2.getVersao());

            // Usuario 1 grava primeiro: versao 0 -> 1.
            faturaUsuario1.setValorTotal(new BigDecimal("100.00"));
            usuario1.getTransaction().commit();
            assertEquals(1, faturaUsuario1.getVersao());

            // Usuario 2 grava sobre a leitura obsoleta: escrita rejeitada.
            faturaUsuario2.setValorTotal(new BigDecimal("200.00"));
            assertFalhaDeBloqueioOtimista(() -> usuario2.getTransaction().commit());
        } finally {
            rollbackSeAtiva(usuario1);
            rollbackSeAtiva(usuario2);
            usuario1.close();
            usuario2.close();
        }

        // A escrita do usuario 1 foi preservada; a do usuario 2 nao.
        Fatura resultado = buscarFaturaAtualizada();
        assertEquals(new BigDecimal("100.00"), resultado.getValorTotal());
        assertEquals(1, resultado.getVersao());
    }

    @Test
    void atualizacoesSequenciaisIncrementamVersao() {
        assertEquals(Integer.valueOf(0), buscarFaturaAtualizada().getVersao());

        atualizarValor(new BigDecimal("50.00"));
        assertEquals(Integer.valueOf(1), buscarFaturaAtualizada().getVersao());

        atualizarValor(new BigDecimal("60.00"));
        Fatura resultado = buscarFaturaAtualizada();
        assertEquals(Integer.valueOf(2), resultado.getVersao());
        assertEquals(new BigDecimal("60.00"), resultado.getValorTotal());
    }

    private void atualizarValor(BigDecimal novoValor) {
        EntityManager em = entityManagerFactory.createEntityManager();
        try {
            em.getTransaction().begin();
            Fatura fatura = em.find(Fatura.class, faturaId);
            fatura.setValorTotal(novoValor);
            em.getTransaction().commit();
        } catch (RuntimeException e) {
            rollbackSeAtiva(em);
            throw e;
        } finally {
            em.close();
        }
    }

    private Fatura buscarFaturaAtualizada() {
        EntityManager em = entityManagerFactory.createEntityManager();
        try {
            Fatura fatura = em.find(Fatura.class, faturaId);
            // Forca a leitura dos campos escalares antes de fechar o EM.
            return new Fatura() {{
                setId(fatura.getId());
                setValorTotal(fatura.getValorTotal());
                setVersao(fatura.getVersao());
            }};
        } finally {
            em.close();
        }
    }

    private Integer persistirFatura(BigDecimal valor) {
        EntityManager em = entityManagerFactory.createEntityManager();
        try {
            em.getTransaction().begin();

            Assinante assinante = new Assinante();
            assinante.setNome("Cliente Teste Otimista");
            assinante.setCpf("000.000.000-09");
            assinante.setEmail("otimista@fake.com");
            assinante.setTelefone("83991010009");
            assinante.setContaAtiva(true);
            em.persist(assinante);

            StatusCobranca status = new StatusCobranca();
            status.setNome(StatusCobrancaDescricao.PENDENTE);
            em.persist(status);

            Fatura fatura = new Fatura();
            fatura.setAssinante(assinante);
            fatura.setStatusCobranca(status);
            fatura.setDataEmissao(LocalDate.of(2026, 1, 1));
            fatura.setDataVencimento(LocalDate.of(2026, 1, 10));
            fatura.setValorTotal(valor);
            em.persist(fatura);

            em.getTransaction().commit();
            return fatura.getId();
        } catch (RuntimeException e) {
            rollbackSeAtiva(em);
            throw e;
        } finally {
            em.close();
        }
    }

    private Version assertAnotacaoVersion() {
        try {
            return Fatura.class.getDeclaredField("versao").getAnnotation(Version.class);
        } catch (NoSuchFieldException e) {
            fail("Fatura deveria declarar o campo versao", e);
            return null;
        }
    }

    private void assertFalhaDeBloqueioOtimista(Runnable acao) {
        try {
            acao.run();
            fail("Esperava-se falha de bloqueio otimista na segunda escrita");
        } catch (RuntimeException e) {
            assertTrue(causadoPorBloqueioOtimista(e),
                    "Excecao deveria ser de bloqueio otimista, mas foi: " + e);
        }
    }

    private boolean causadoPorBloqueioOtimista(Throwable erro) {
        for (Throwable atual = erro; atual != null; atual = atual.getCause()) {
            if (atual instanceof OptimisticLockException
                    || atual instanceof OptimisticLockingFailureException) {
                return true;
            }
        }
        return false;
    }

    private void rollbackSeAtiva(EntityManager em) {
        if (em.isOpen() && em.getTransaction().isActive()) {
            em.getTransaction().rollback();
        }
    }
}
