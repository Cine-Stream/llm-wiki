package com.example.cinestream.obra;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Field;
import java.util.Arrays;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.Version;

/**
 * Teste demonstrativo SEM bloqueio otimista (Obra nao declara {@code @Version}).
 *
 * <p>Duas transacoes (dois {@link EntityManager}) leem a mesma obra, alteram
 * o mesmo campo e gravam em sequencia. Como nao ha coluna de versao, o
 * Hibernate nao inclui clausula de versao no {@code UPDATE}: a segunda escrita
 * e aceita sem erro e sobrescreve a primeira em silencio. Esse e o
 * "lost update" que o bloqueio otimista (ver Fatura) evita.
 *
 * <p>O {@code NOT_SUPPORTED} desliga a transacao do teste para cada
 * usuario controlar a propria transacao manualmente, como em duas
 * requisicoes distintas.
 */
@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:obra-sem-otimista;DB_CLOSE_DELAY=-1",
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
class ObraSemBloqueioOtimistaTest {

    @Autowired
    private EntityManagerFactory entityManagerFactory;

    private Integer obraId;

    @BeforeEach
    void prepararObra() {
        obraId = persistirObra("Titulo Original");
    }

    @AfterEach
    void limparBanco() {
        EntityManager em = entityManagerFactory.createEntityManager();
        try {
            em.getTransaction().begin();
            em.createQuery("delete from Obra").executeUpdate();
            em.getTransaction().commit();
        } catch (RuntimeException e) {
            rollbackSeAtiva(em);
            throw e;
        } finally {
            em.close();
        }
    }

    @Test
    void obraNaoPossuiCampoVersionado() {
        boolean temVersion = Arrays.stream(Obra.class.getDeclaredFields())
                .anyMatch(campo -> campo.isAnnotationPresent(Version.class));
        assertTrue(!temVersion,
                "Obra nao deve declarar @Version: e ela a entidade SEM bloqueio otimista");
        // A ausencia e confirmada tambem pela ausencia de um campo de versao.
        boolean temCampoVersao = Arrays.stream(Obra.class.getDeclaredFields())
                .map(Field::getName)
                .anyMatch(nome -> nome.toLowerCase().contains("vers"));
        assertTrue(!temCampoVersao, "Obra nao deve ter campo de versao");
    }

    @Test
    void segundoUsuarioSobrescrevePrimeiroSemErroLostUpdate() {
        EntityManager usuario1 = entityManagerFactory.createEntityManager();
        EntityManager usuario2 = entityManagerFactory.createEntityManager();
        try {
            usuario1.getTransaction().begin();
            usuario2.getTransaction().begin();

            // Os dois leem a MESMA obra antes de qualquer escrita.
            Obra obraUsuario1 = usuario1.find(Obra.class, obraId);
            Obra obraUsuario2 = usuario2.find(Obra.class, obraId);
            assertEquals("Titulo Original", obraUsuario1.getTitulo());
            assertEquals("Titulo Original", obraUsuario2.getTitulo());

            // Usuario 1 grava primeiro.
            obraUsuario1.setTitulo("Titulo do Usuario 1");
            usuario1.getTransaction().commit();

            // Usuario 2 grava sobre a leitura obsoleta: SEM erro, sem aviso.
            // E esse o comportamento contrario ao de Fatura (@Version).
            obraUsuario2.setTitulo("Titulo do Usuario 2");
            assertDoesNotThrow(() -> usuario2.getTransaction().commit(),
                    "Sem @Version a segunda escrita nao pode ser rejeitada");
        } finally {
            rollbackSeAtiva(usuario1);
            rollbackSeAtiva(usuario2);
            usuario1.close();
            usuario2.close();
        }

        // A alteracao do usuario 1 foi perdida em silencio (lost update):
        // no banco ficou apenas o titulo do usuario 2.
        assertEquals("Titulo do Usuario 2", buscarTituloAtualizado());
    }

    @Test
    void escritaSequencialTambemFuncionaSemBloqueio() {
        atualizarTitulo("Titulo Sequencial 1");
        assertEquals("Titulo Sequencial 1", buscarTituloAtualizado());

        atualizarTitulo("Titulo Sequencial 2");
        assertEquals("Titulo Sequencial 2", buscarTituloAtualizado());
    }

    private void atualizarTitulo(String novoTitulo) {
        EntityManager em = entityManagerFactory.createEntityManager();
        try {
            em.getTransaction().begin();
            Obra obra = em.find(Obra.class, obraId);
            obra.setTitulo(novoTitulo);
            em.getTransaction().commit();
        } catch (RuntimeException e) {
            rollbackSeAtiva(em);
            throw e;
        } finally {
            em.close();
        }
    }

    private String buscarTituloAtualizado() {
        EntityManager em = entityManagerFactory.createEntityManager();
        try {
            return em.find(Obra.class, obraId).getTitulo();
        } finally {
            em.close();
        }
    }

    private Integer persistirObra(String titulo) {
        EntityManager em = entityManagerFactory.createEntityManager();
        try {
            em.getTransaction().begin();
            Obra obra = new Obra();
            obra.setTitulo(titulo);
            obra.setSinopse("Sinopse usada no teste sem bloqueio otimista.");
            obra.setAnoLancamento((short) 2024);
            obra.setIdadeMinimaRecomendada((short) 12);
            em.persist(obra);
            em.getTransaction().commit();
            return obra.getId();
        } catch (RuntimeException e) {
            rollbackSeAtiva(em);
            throw e;
        } finally {
            em.close();
        }
    }

    private void rollbackSeAtiva(EntityManager em) {
        if (em.isOpen() && em.getTransaction().isActive()) {
            em.getTransaction().rollback();
        }
    }
}
