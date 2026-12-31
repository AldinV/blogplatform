<?php
use Firebase\JWT\JWT;
use Firebase\JWT\Key;

class AccessDenied extends RuntimeException {}

class ApiMiddleware {
  public static function log(string $event, string $level = 'info'): void {
    $directory = __DIR__ . '/../logs';
    if (!is_dir($directory)) @mkdir($directory, 0750, true);
    $user = Flight::get('actor');
    $line = sprintf("[%s] %s %s user=%s role=%s\n", date(DATE_ATOM), strtoupper($level),
      $event, $user['id'] ?? '-', $user['role'] ?? '-');
    if (@file_put_contents("$directory/$level.log", $line, FILE_APPEND | LOCK_EX) === false) {
      error_log(trim($line));
    }
  }

  public static function start(): void {
    register_shutdown_function(function () {
      $status = http_response_code();
      $route = explode('?', $_SERVER['REQUEST_URI'])[0];
      $request = $_SERVER['REQUEST_METHOD'] . " $route $status";
      self::log($request);
      if (in_array($status, [401, 403], true) || $status >= 500 ||
          ($status >= 400 && str_ends_with($route, '/auth/login'))) {
        self::log("Rejected $request", 'error');
      }
    });
  }

  public static function key(): string {
    $key = configValue('JWT_SECRET');
    if (!$key || strlen($key) < 32) throw new RuntimeException('JWT configuration missing');
    return $key;
  }

  public static function authenticate(): bool {
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    if (preg_match('/^Bearer (\S+)$/i', $header, $match)) {
      try {
        $claims = JWT::decode($match[1], new Key(self::key(), 'HS256'));
      } catch (UnexpectedValueException | DomainException $error) {
        $claims = null;
      }
      if (isset($claims->exp, $claims->sub)) {
        $user = Flight::usersService()->getById((int)$claims->sub);
        if ($user) {
          Flight::set('actor', $user);
          return true;
        }
      }
    }
    throw new AccessDenied('Please sign in again.', 401);
  }

  public static function requireRole(string $role): Closure {
    return function () use ($role) {
      if (Flight::get('actor')['role'] === $role) return true;
      throw new AccessDenied('Administrator access required.', 403);
    };
  }
}

function protectedRoute(string $pattern, callable $handler, ?string $role = 'admin'): void {
  $route = Flight::route($pattern, $handler);
  $route->addMiddleware(fn() => ApiMiddleware::authenticate());
  if ($role) $route->addMiddleware(ApiMiddleware::requireRole($role));
}

function publicRoute(string $pattern, callable $handler): void {
  Flight::route($pattern, $handler)->addMiddleware(fn() =>
    empty($_SERVER['HTTP_AUTHORIZATION']) || ApiMiddleware::authenticate());
}

function memberRoute(string $pattern, callable $handler): void {
  protectedRoute($pattern, $handler, null);
}
