<?php
use Firebase\JWT\JWT;
use OpenApi\Annotations as OA;

/**
 * @OA\Post(path="/auth/register", summary="Register a regular user",
 *   @OA\RequestBody(required=true, @OA\JsonContent(required={"name","email","password"},
 *     @OA\Property(property="name", type="string"),
 *     @OA\Property(property="email", type="string"),
 *     @OA\Property(property="password", type="string", format="password"))),
 *   @OA\Response(response=201, description="Registered user"),
 *   @OA\Response(response=400, description="Invalid account details"))
 */
Flight::route('POST /auth/register', function () {
  $data = apiBody();
  $data['role'] = 'user';
  $user = Flight::usersService()->create($data);
  Flight::set('actor', $user);
  ApiMiddleware::log('Registration succeeded');
  Flight::json($user, 201);
});

/**
 * @OA\Post(path="/auth/login", summary="Sign in",
 *   @OA\RequestBody(required=true, @OA\JsonContent(required={"email","password"},
 *     @OA\Property(property="email", type="string"),
 *     @OA\Property(property="password", type="string", format="password"))),
 *   @OA\Response(response=200, description="Bearer token and user"),
 *   @OA\Response(response=401, description="Invalid credentials"))
 */
Flight::route('POST /auth/login', function () {
  $user = Flight::usersService()->login(apiBody());
  if (!$user) {
    ApiMiddleware::log('Login failed', 'error');
    Flight::json(['error' => 'Invalid email or password.'], 401);
    return;
  }
  $now = time();
  $token = JWT::encode(['sub' => (string)$user['id'], 'iat' => $now, 'exp' => $now + 3600],
    ApiMiddleware::key(), 'HS256');
  Flight::set('actor', $user);
  ApiMiddleware::log('Login succeeded');
  Flight::json(['token' => $token, 'user' => $user]);
});

/**
 * @OA\Get( security={{"bearerAuth":{}}},path="/auth/me", summary="Current profile",
 *   @OA\Response(response=200, description="Signed-in user"),
 *   @OA\Response(response=401, description="Sign in required"))
 */
memberRoute('GET /auth/me', function () {
  Flight::json(Flight::get('actor'));
});

/**
 * @OA\Put( security={{"bearerAuth":{}}},path="/auth/me", summary="Update own profile",
 *   @OA\RequestBody(required=true, @OA\JsonContent(
 *     @OA\Property(property="name", type="string"),
 *     @OA\Property(property="email", type="string"),
 *     @OA\Property(property="password", type="string", format="password"))),
 *   @OA\Response(response=200, description="Updated user"),
 *   @OA\Response(response=401, description="Sign in required"))
 */
memberRoute('PUT /auth/me', function () {
  $data = apiBody();
  unset($data['role']);
  apiRecord(Flight::usersService()->update((int)Flight::get('actor')['id'], $data));
});
