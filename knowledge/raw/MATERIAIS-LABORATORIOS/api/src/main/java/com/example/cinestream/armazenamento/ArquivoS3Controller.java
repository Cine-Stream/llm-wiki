package com.example.cinestream.armazenamento;

import java.io.IOException;
import java.util.Set;
import java.util.UUID;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import io.swagger.v3.oas.annotations.Operation;

@RestController
@RequestMapping("/arquivos")
public class ArquivoS3Controller {

    private static final String PREFIXO = "arquivos/";
    private static final Set<String> TIPOS_VISUALIZAVEIS = Set.of(
            "image/png", "image/jpeg", "image/gif", "image/webp", "text/plain", "application/pdf");
    private final ArmazenamentoS3Service armazenamento;
    private final S3Properties properties;

    public ArquivoS3Controller(ArmazenamentoS3Service armazenamento, S3Properties properties) {
        this.armazenamento = armazenamento;
        this.properties = properties;
    }

    @Operation(summary = "Envia um arquivo para o bucket S3")
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public ResponseEntity<ArquivoS3Response> enviar(@RequestPart("arquivo") MultipartFile arquivo) {
        exigirConfigurado();
        if (arquivo == null || arquivo.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Envie um arquivo no campo 'arquivo'.");
        }
        if (arquivo.getSize() > properties.getMaxBytes()) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Arquivo excede o limite configurado.");
        }

        String tipo = StringUtils.hasText(arquivo.getContentType())
                ? arquivo.getContentType()
                : MediaType.APPLICATION_OCTET_STREAM_VALUE;
        byte[] conteudo;
        try {
            conteudo = arquivo.getBytes();
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Nao foi possivel ler o arquivo enviado.");
        }
        String chave = PREFIXO + UUID.randomUUID();
        armazenamento.enviar(chave, conteudo, tipo);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new ArquivoS3Response(chave, tipo, conteudo.length));
    }

    @Operation(summary = "Remove um arquivo do bucket S3")
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remover(@PathVariable("id") UUID id) {
        exigirConfigurado();
        armazenamento.removerArquivo(chave(id));
    }

    @Operation(summary = "Baixa um arquivo do bucket S3")
    @GetMapping("/{id}")
    public ResponseEntity<byte[]> baixar(@PathVariable("id") UUID id) {
        return recuperar(id, false);
    }

    @Operation(summary = "Le ou visualiza um arquivo seguro diretamente no navegador")
    @GetMapping("/{id}/visualizar")
    public ResponseEntity<byte[]> visualizar(@PathVariable("id") UUID id) {
        return recuperar(id, true);
    }

    private ResponseEntity<byte[]> recuperar(UUID id, boolean visualizar) {
        exigirConfigurado();
        ArmazenamentoS3Service.ArquivoS3 arquivo = armazenamento.baixar(chave(id));
        MediaType tipo = tipoSeguro(arquivo.contentType());
        boolean inline = visualizar && TIPOS_VISUALIZAVEIS.contains(tipo.toString().toLowerCase());
        return ResponseEntity.ok()
                .contentType(tipo)
                .contentLength(arquivo.conteudo().length)
                .header("Content-Disposition", ContentDisposition.builder(inline ? "inline" : "attachment")
                        .filename(id.toString())
                        .build().toString())
                .header("X-Content-Type-Options", "nosniff")
                .header("Content-Security-Policy", "sandbox; default-src 'none'")
                .body(arquivo.conteudo());
    }

    private MediaType tipoSeguro(String valor) {
        try {
            return StringUtils.hasText(valor) ? MediaType.parseMediaType(valor) : MediaType.APPLICATION_OCTET_STREAM;
        } catch (IllegalArgumentException exception) {
            return MediaType.APPLICATION_OCTET_STREAM;
        }
    }

    private String chave(UUID id) {
        return PREFIXO + id;
    }

    private void exigirConfigurado() {
        if (!armazenamento.estaConfigurado()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Armazenamento S3 nao configurado.");
        }
    }
}
