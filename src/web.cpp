#ifdef _WIN32
#include <winsock2.h>
#include <ws2tcpip.h>
#else
#include <arpa/inet.h>
#include <sys/socket.h>
#include <unistd.h>
#endif

#include <fstream>
#include <iostream>
#include <iterator>
#include <stdexcept>
#include <string>

namespace {
#ifdef _WIN32
using Socket = SOCKET;
constexpr Socket invalidSocket = INVALID_SOCKET;
void closeSocket(Socket socket) { closesocket(socket); }
#else
using Socket = int;
constexpr Socket invalidSocket = -1;
void closeSocket(Socket socket) { close(socket); }
#endif

struct Connection {
    Socket socket;
    ~Connection() { if (socket != invalidSocket) closeSocket(socket); }
};

struct Asset {
    std::string path;
    std::string type;
    std::string body;
};

Asset load(const char* path, const char* file, const char* type) {
    std::ifstream input(file, std::ios::binary);
    if (!input) throw std::runtime_error(std::string("Cannot open ") + file + "; run from the project root");
    return {path, type, {std::istreambuf_iterator<char>(input), {}}};
}

void reply(Socket socket, const std::string& request, const Asset (&assets)[3]) {
    std::string status = "404 Not Found";
    std::string type = "text/plain; charset=utf-8";
    std::string body = "Not found";
    for (const auto& asset : assets) {
        if (request.rfind("GET " + asset.path + " HTTP/", 0) == 0) {
            status = "200 OK";
            type = asset.type;
            body = asset.body;
            break;
        }
    }
    const std::string header = "HTTP/1.1 " + status + "\r\nContent-Type: " + type
        + "\r\nContent-Length: " + std::to_string(body.size())
        + "\r\nConnection: close\r\nCache-Control: no-store\r\n\r\n";
    const std::string response = header + body;
    std::size_t written = 0;
    while (written < response.size()) {
#ifdef MSG_NOSIGNAL
        constexpr int sendFlags = MSG_NOSIGNAL;
#else
        constexpr int sendFlags = 0;
#endif
        const auto count = send(socket, response.data() + written, static_cast<int>(response.size() - written), sendFlags);
        if (count <= 0) return;
        written += static_cast<std::size_t>(count);
    }
}
}

namespace delivery {
void serve() {
    const Asset assets[]{
        load("/", "web/index.html", "text/html; charset=utf-8"),
        load("/style.css", "web/style.css", "text/css; charset=utf-8"),
        load("/app.js", "web/app.js", "text/javascript; charset=utf-8")
    };
#ifdef _WIN32
    WSADATA data{};
    if (WSAStartup(MAKEWORD(2, 2), &data) != 0) throw std::runtime_error("Cannot initialize Winsock");
    struct Winsock { ~Winsock() { WSACleanup(); } } winsock;
#endif
    const Connection server{socket(AF_INET, SOCK_STREAM, IPPROTO_TCP)};
    if (server.socket == invalidSocket) throw std::runtime_error("Cannot create the HTTP socket");
    sockaddr_in address{};
    address.sin_family = AF_INET;
    address.sin_port = htons(8080);
    address.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
    if (bind(server.socket, reinterpret_cast<const sockaddr*>(&address), sizeof address) != 0 ||
        listen(server.socket, 8) != 0) {
        throw std::runtime_error("Cannot listen on http://127.0.0.1:8080");
    }
    std::cout << "DApp: http://127.0.0.1:8080" << std::endl;
    while (true) {
        const Connection client{accept(server.socket, nullptr, nullptr)};
        if (client.socket == invalidSocket) throw std::runtime_error("HTTP connection failed");
#ifdef _WIN32
        const DWORD timeout = 2000;
        setsockopt(client.socket, SOL_SOCKET, SO_RCVTIMEO, reinterpret_cast<const char*>(&timeout), sizeof timeout);
#else
        const timeval timeout{2, 0};
        setsockopt(client.socket, SOL_SOCKET, SO_RCVTIMEO, &timeout, sizeof timeout);
#endif
        std::string request;
        char buffer[1024];
        while (request.size() < 8192 && request.find("\r\n") == std::string::npos) {
            const auto count = recv(client.socket, buffer, sizeof buffer, 0);
            if (count <= 0) break;
            request.append(buffer, static_cast<std::size_t>(count));
        }
        if (request.find("\r\n") != std::string::npos) reply(client.socket, request, assets);
    }
}
}
