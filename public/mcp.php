<?php
// Read-only MCP server (Streamable HTTP transport, stateless, JSON responses).
// Endpoint: https://viserix.com/mcp  (rewritten here by .htaccess)
// Data: site-data.json, written by scripts/agent-ready.mjs at build time.

declare(strict_types=1);

const SERVER_NAME = 'viserix-portfolio';
const SERVER_VERSION = '1.0.0';
const PROTOCOL_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];

if (!function_exists('array_is_list')) { // PHP < 8.1
    function array_is_list(array $a): bool
    {
        return $a === [] || array_keys($a) === range(0, count($a) - 1);
    }
}

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version');
header('Access-Control-Expose-Headers: Mcp-Session-Id');
header('X-Robots-Tag: noindex');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}
if ($method !== 'POST') {
    // No server-initiated stream: GET is not supported (allowed by the spec).
    header('Allow: POST, OPTIONS');
    http_response_code(405);
    header('Content-Type: application/json');
    echo json_encode(['error' => 'Use POST with a JSON-RPC message. See /.well-known/mcp/server-card.json']);
    exit;
}

function respond(int $status, $body = null): void
{
    http_response_code($status);
    if ($body !== null) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($body, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    }
    exit;
}

function rpc_error($id, int $code, string $message): array
{
    return ['jsonrpc' => '2.0', 'id' => $id, 'error' => ['code' => $code, 'message' => $message]];
}

function text_result($data): array
{
    return [
        'content' => [[
            'type' => 'text',
            'text' => json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE),
        ]],
        'structuredContent' => is_array($data) && array_is_list($data) ? ['items' => $data] : $data,
    ];
}

function load_data(): array
{
    $raw = @file_get_contents(__DIR__ . '/site-data.json');
    $data = $raw === false ? null : json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function tools(): array
{
    $readOnly = ['readOnlyHint' => true, 'openWorldHint' => false];
    $empty = ['type' => 'object', 'properties' => new stdClass(), 'additionalProperties' => false];
    return [
        [
            'name' => 'get_profile',
            'title' => 'Get profile',
            'description' => 'Who Myron Ilchenko is: bio, years of experience, skills, CV link and social profiles.',
            'inputSchema' => $empty,
            'annotations' => $readOnly,
        ],
        [
            'name' => 'list_projects',
            'title' => 'List projects',
            'description' => 'All portfolio projects with id, title, description, tech stack and links.',
            'inputSchema' => $empty,
            'annotations' => $readOnly,
        ],
        [
            'name' => 'get_project',
            'title' => 'Get project',
            'description' => 'Full details of one project. Use an id from list_projects, e.g. "kernelos".',
            'inputSchema' => [
                'type' => 'object',
                'properties' => ['id' => ['type' => 'string', 'description' => 'Project id']],
                'required' => ['id'],
                'additionalProperties' => false,
            ],
            'annotations' => $readOnly,
        ],
        [
            'name' => 'get_contact',
            'title' => 'Get contact details',
            'description' => 'How to contact Myron Ilchenko: email, contact page and social profiles.',
            'inputSchema' => $empty,
            'annotations' => $readOnly,
        ],
    ];
}

function call_tool(string $name, array $args): array
{
    $data = load_data();
    switch ($name) {
        case 'get_profile':
            return text_result(($data['person'] ?? []) + ['techStack' => $data['techStack'] ?? [], 'social' => $data['social'] ?? []]);
        case 'list_projects':
            return text_result(array_map(
                fn($p) => array_intersect_key($p, array_flip(['id', 'title', 'description', 'techStack', 'url', 'link', 'github'])),
                $data['projects'] ?? []
            ));
        case 'get_project':
            $id = strtolower(trim((string)($args['id'] ?? '')));
            foreach ($data['projects'] ?? [] as $p) {
                if (strtolower((string)$p['id']) === $id) {
                    return text_result($p);
                }
            }
            $ids = implode(', ', array_map(fn($p) => $p['id'], $data['projects'] ?? []));
            return ['content' => [['type' => 'text', 'text' => "No project with id \"$id\". Known ids: $ids"]], 'isError' => true];
        case 'get_contact':
            return text_result(($data['contact'] ?? []) + ['social' => $data['social'] ?? []]);
    }
    throw new InvalidArgumentException("Unknown tool: $name");
}

function handle(array $msg): ?array
{
    $id = $msg['id'] ?? null;
    $method = $msg['method'] ?? null;
    $isRequest = array_key_exists('id', $msg);

    if (($msg['jsonrpc'] ?? null) !== '2.0' || !is_string($method)) {
        // Responses from the client (we never send requests) or malformed input.
        return $isRequest && $method !== null ? rpc_error($id, -32600, 'Invalid Request') : null;
    }
    if (!$isRequest) {
        return null; // notifications, e.g. notifications/initialized
    }

    $params = is_array($msg['params'] ?? null) ? $msg['params'] : [];
    switch ($method) {
        case 'initialize':
            $asked = (string)($params['protocolVersion'] ?? '');
            $version = in_array($asked, PROTOCOL_VERSIONS, true) ? $asked : PROTOCOL_VERSIONS[0];
            return ['jsonrpc' => '2.0', 'id' => $id, 'result' => [
                'protocolVersion' => $version,
                'capabilities' => ['tools' => ['listChanged' => false]],
                'serverInfo' => ['name' => SERVER_NAME, 'title' => 'Viserix portfolio', 'version' => SERVER_VERSION],
                'instructions' => 'Read-only facts about Myron Ilchenko, a system programmer: profile, projects and contact details. Full site summary: https://viserix.com/llms.txt',
            ]];
        case 'ping':
            return ['jsonrpc' => '2.0', 'id' => $id, 'result' => new stdClass()];
        case 'tools/list':
            return ['jsonrpc' => '2.0', 'id' => $id, 'result' => ['tools' => tools()]];
        case 'tools/call':
            $args = is_array($params['arguments'] ?? null) ? $params['arguments'] : [];
            try {
                return ['jsonrpc' => '2.0', 'id' => $id, 'result' => call_tool((string)($params['name'] ?? ''), $args)];
            } catch (InvalidArgumentException $e) {
                return rpc_error($id, -32602, $e->getMessage());
            }
        case 'resources/list':
            return ['jsonrpc' => '2.0', 'id' => $id, 'result' => ['resources' => []]];
        case 'prompts/list':
            return ['jsonrpc' => '2.0', 'id' => $id, 'result' => ['prompts' => []]];
    }
    return rpc_error($id, -32601, "Method not found: $method");
}

$body = file_get_contents('php://input', false, null, 0, 65536);
$msg = json_decode($body ?: '', true);
if (!is_array($msg)) {
    respond(400, rpc_error(null, -32700, 'Parse error'));
}

if (array_is_list($msg)) {
    // JSON-RPC batch (accepted by older protocol versions).
    $out = array_values(array_filter(array_map(fn($m) => is_array($m) ? handle($m) : rpc_error(null, -32600, 'Invalid Request'), $msg)));
    $out ? respond(200, $out) : respond(202);
}

$reply = handle($msg);
$reply === null ? respond(202) : respond(200, $reply);
