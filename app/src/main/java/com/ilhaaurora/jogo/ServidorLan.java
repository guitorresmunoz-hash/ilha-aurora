package com.ilhaaurora.jogo;

import java.io.DataInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.SocketTimeoutException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * "Sala" de jogo na rede local, sem servidor externo.
 *
 * O celular do anfitrião abre um servidor WebSocket bem simples que só repassa as
 * mensagens: tudo que um jogador envia chega aos outros, no formato "id|mensagem".
 * Toda a lógica do jogo fica no JavaScript. A sala também se anuncia por UDP
 * broadcast para que os outros celulares do mesmo Wi-Fi a encontrem sozinhos.
 */
public class ServidorLan {

    public static final int PORTA = 41700;
    public static final int PORTA_ANUNCIO = 41701;
    private static final String GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";

    private ServerSocket servidor;
    private final List<Cliente> clientes = new CopyOnWriteArrayList<>();
    private int proxId = 1;
    private volatile boolean ativo = false;
    private String nomeSala = "Sala";
    private int porta = 0;

    public synchronized int iniciar(String nome) throws IOException {
        if (ativo) return porta;
        nomeSala = limpar(nome);
        IOException ultimo = null;
        for (int p = PORTA; p < PORTA + 10; p++) {
            try {
                ServerSocket s = new ServerSocket();
                s.setReuseAddress(true);
                s.bind(new InetSocketAddress(p));
                servidor = s;
                porta = p;
                break;
            } catch (IOException e) {
                ultimo = e;
            }
        }
        if (servidor == null) throw ultimo != null ? ultimo : new IOException("sem porta livre");
        ativo = true;
        Thread aceitar = new Thread(this::aceitarConexoes, "sala-aceitar");
        aceitar.setDaemon(true);
        aceitar.start();
        Thread anunciar = new Thread(this::anunciar, "sala-anuncio");
        anunciar.setDaemon(true);
        anunciar.start();
        return porta;
    }

    public synchronized void parar() {
        ativo = false;
        try { if (servidor != null) servidor.close(); } catch (IOException ignorado) { }
        servidor = null;
        for (Cliente c : clientes) c.fechar();
        clientes.clear();
    }

    public boolean isAtivo() { return ativo; }

    // ------------------------------------------------------------------
    //  Conexões
    // ------------------------------------------------------------------
    private void aceitarConexoes() {
        while (ativo) {
            try {
                Socket s = servidor.accept();
                s.setTcpNoDelay(true);
                Thread t = new Thread(() -> atender(s), "sala-cliente");
                t.setDaemon(true);
                t.start();
            } catch (IOException e) {
                if (!ativo) return;
            }
        }
    }

    private void atender(Socket s) {
        Cliente c = null;
        try {
            InputStream in = s.getInputStream();
            OutputStream out = s.getOutputStream();
            if (!apertoDeMao(in, out)) { s.close(); return; }
            synchronized (this) { c = new Cliente(proxId++, s, out); }
            clientes.add(c);
            c.enviar("0|{\"t\":\"_id\",\"id\":" + c.id + "}");
            repassar(0, "{\"t\":\"_entrou\",\"id\":" + c.id + "}", c);
            lerQuadros(c, new DataInputStream(in));
        } catch (IOException ignorado) {
            // conexão caiu
        } finally {
            if (c != null) {
                clientes.remove(c);
                c.fechar();
                repassar(0, "{\"t\":\"_saiu\",\"id\":" + c.id + "}", null);
            } else {
                try { s.close(); } catch (IOException ignorado) { }
            }
        }
    }

    private boolean apertoDeMao(InputStream in, OutputStream out) throws IOException {
        StringBuilder sb = new StringBuilder();
        int b, n = 0;
        while ((b = in.read()) != -1) {
            sb.append((char) b);
            if (++n > 8192) return false;
            if (sb.length() >= 4 && sb.substring(sb.length() - 4).equals("\r\n\r\n")) break;
        }
        String chave = null;
        for (String linha : sb.toString().split("\r\n")) {
            int i = linha.indexOf(':');
            if (i > 0 && linha.substring(0, i).trim().equalsIgnoreCase("Sec-WebSocket-Key")) chave = linha.substring(i + 1).trim();
        }
        if (chave == null) return false;
        String aceite;
        try {
            MessageDigest sha1 = MessageDigest.getInstance("SHA-1");
            aceite = Base64.getEncoder().encodeToString(sha1.digest((chave + GUID).getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            return false;
        }
        String resp = "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + aceite + "\r\n\r\n";
        out.write(resp.getBytes(StandardCharsets.UTF_8));
        out.flush();
        return true;
    }

    private void lerQuadros(Cliente c, DataInputStream in) throws IOException {
        java.io.ByteArrayOutputStream partes = new java.io.ByteArrayOutputStream();
        while (ativo) {
            int b0 = in.read();
            if (b0 < 0) return;
            int b1 = in.readUnsignedByte();
            boolean fim = (b0 & 0x80) != 0;
            int op = b0 & 0x0F;
            boolean mascara = (b1 & 0x80) != 0;
            long tam = b1 & 0x7F;
            if (tam == 126) tam = in.readUnsignedShort();
            else if (tam == 127) tam = in.readLong();
            if (tam > 1_000_000) return; // mensagem grande demais
            byte[] m = new byte[4];
            if (mascara) in.readFully(m);
            byte[] dados = new byte[(int) tam];
            in.readFully(dados);
            if (mascara) for (int i = 0; i < dados.length; i++) dados[i] ^= m[i & 3];
            if (op == 8) return; // fechar
            if (op == 9) { c.enviarQuadro(0xA, dados); continue; } // ping -> pong
            if (op == 0xA) continue;
            if (op == 1 || op == 0) {
                partes.write(dados);
                if (fim) {
                    String txt = new String(partes.toByteArray(), StandardCharsets.UTF_8);
                    partes.reset();
                    repassar(c.id, txt, c);
                }
            }
        }
    }

    /** Envia a mensagem de "deId" para todos, menos para "exceto". */
    private void repassar(int deId, String txt, Cliente exceto) {
        String msg = deId + "|" + txt;
        for (Cliente o : clientes) if (o != exceto) o.enviar(msg);
    }

    private static class Cliente {
        final int id;
        final Socket socket;
        final OutputStream out;

        Cliente(int id, Socket socket, OutputStream out) {
            this.id = id;
            this.socket = socket;
            this.out = out;
        }

        void enviar(String txt) { enviarQuadro(0x1, txt.getBytes(StandardCharsets.UTF_8)); }

        synchronized void enviarQuadro(int op, byte[] d) {
            try {
                out.write(0x80 | op);
                if (d.length < 126) out.write(d.length);
                else if (d.length < 65536) { out.write(126); out.write((d.length >> 8) & 0xFF); out.write(d.length & 0xFF); }
                else { out.write(127); for (int i = 7; i >= 0; i--) out.write((int) (((long) d.length >> (8 * i)) & 0xFF)); }
                out.write(d);
                out.flush();
            } catch (IOException e) {
                fechar();
            }
        }

        void fechar() { try { socket.close(); } catch (IOException ignorado) { } }
    }

    // ------------------------------------------------------------------
    //  Anúncio e busca de salas na rede (UDP broadcast)
    // ------------------------------------------------------------------
    private void anunciar() {
        try (DatagramSocket ds = new DatagramSocket()) {
            ds.setBroadcast(true);
            while (ativo) {
                byte[] msg = ("ILHA_AURORA|" + nomeSala + "|" + porta + "|" + clientes.size()).getBytes(StandardCharsets.UTF_8);
                for (InetAddress destino : enderecosBroadcast()) {
                    try { ds.send(new DatagramPacket(msg, msg.length, destino, PORTA_ANUNCIO)); } catch (IOException ignorado) { }
                }
                try { Thread.sleep(1000); } catch (InterruptedException e) { return; }
            }
        } catch (IOException ignorado) {
            // sem anúncio: ainda dá para entrar digitando o IP
        }
    }

    private static List<InetAddress> enderecosBroadcast() {
        List<InetAddress> lista = new ArrayList<>();
        try {
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ni.isUp() || ni.isLoopback()) continue;
                for (InterfaceAddress ia : ni.getInterfaceAddresses()) if (ia.getBroadcast() != null) lista.add(ia.getBroadcast());
            }
            lista.add(InetAddress.getByName("255.255.255.255"));
        } catch (Exception ignorado) { }
        return lista;
    }

    /** Escuta anúncios por alguns milissegundos e devolve um JSON com as salas encontradas. */
    public static String buscar(int ms) {
        Map<String, String> salas = new LinkedHashMap<>();
        try (DatagramSocket ds = new DatagramSocket(null)) {
            ds.setReuseAddress(true);
            ds.setBroadcast(true);
            ds.bind(new InetSocketAddress(PORTA_ANUNCIO));
            long fim = System.currentTimeMillis() + ms;
            byte[] buf = new byte[512];
            while (System.currentTimeMillis() < fim) {
                ds.setSoTimeout((int) Math.max(1, fim - System.currentTimeMillis()));
                DatagramPacket p = new DatagramPacket(buf, buf.length);
                try { ds.receive(p); } catch (SocketTimeoutException e) { break; }
                String[] partes = new String(p.getData(), 0, p.getLength(), StandardCharsets.UTF_8).split("\\|");
                if (partes.length < 3 || !partes[0].equals("ILHA_AURORA")) continue;
                String ip = p.getAddress().getHostAddress();
                String jogadores = partes.length > 3 ? partes[3] : "0";
                salas.put(ip + ":" + partes[2], "{\"ip\":\"" + ip + "\",\"porta\":" + soNumero(partes[2]) + ",\"nome\":\"" + limpar(partes[1]) + "\",\"jogadores\":" + soNumero(jogadores) + "}");
            }
        } catch (IOException ignorado) { }
        return "[" + String.join(",", salas.values()) + "]";
    }

    /** IP deste aparelho na rede local (Wi-Fi ou roteador do celular). */
    public static String ipLocal() {
        String melhor = "";
        try {
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ni.isUp() || ni.isLoopback()) continue;
                for (InetAddress a : Collections.list(ni.getInetAddresses())) {
                    if (!(a instanceof Inet4Address) || !a.isSiteLocalAddress()) continue;
                    String nome = ni.getName().toLowerCase();
                    if (nome.startsWith("wlan") || nome.startsWith("ap") || nome.startsWith("swlan")) return a.getHostAddress();
                    if (melhor.isEmpty()) melhor = a.getHostAddress();
                }
            }
        } catch (Exception ignorado) { }
        return melhor;
    }

    private static String limpar(String s) {
        if (s == null) return "Sala";
        String r = s.replaceAll("[\"\\\\|\\p{Cntrl}]", "").trim();
        if (r.length() > 24) r = r.substring(0, 24);
        return r.isEmpty() ? "Sala" : r;
    }

    private static String soNumero(String s) {
        String r = s.replaceAll("[^0-9]", "");
        return r.isEmpty() ? "0" : r;
    }
}
