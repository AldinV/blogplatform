<?php
use OpenApi\Annotations as OA;
/**
 * Users routes
 */

/**
 * @OA\Get( security={{"bearerAuth":{}}},
 *   path="/users",
 *   tags={"users"},
 *   summary="List users",
 *   @OA\Parameter(name="limit", in="query", @OA\Schema(type="integer", minimum=0, example=50)),
 *   @OA\Parameter(name="offset", in="query", @OA\Schema(type="integer", minimum=0, example=0)),
 *   @OA\Response(
 *     response=200,
 *     description="List of users",
 *     @OA\JsonContent(type="array", @OA\Items(
 *       type="object",
 *       @OA\Property(property="id", type="integer", example=1),
 *       @OA\Property(property="name", type="string", example="Jane Doe"),
 *       @OA\Property(property="email", type="string", example="jane@example.com"),
 *       @OA\Property(property="role", type="string", example="user"),
 *       @OA\Property(property="created_at", type="string", example="2025-01-01 12:00:00")
 *     ))
 *   ),
 *   @OA\Response(response=500, description="Unexpected server error")
 * )
 */
protectedRoute('GET /users', function(){
  try {
    $q = Flight::request()->query;
    $limit = isset($q['limit']) ? max(0, (int)$q['limit']) : 50;
    $offset = isset($q['offset']) ? max(0, (int)$q['offset']) : 0;
    Flight::json(Flight::usersService()->listAll($limit, $offset));
  } catch (Throwable $e) {
    apiError($e);
  }
});

/**
 * @OA\Get( security={{"bearerAuth":{}}},
 *   path="/users/{id}",
 *   tags={"users"},
 *   summary="Get user by id",
 *   @OA\Parameter(name="id", in="path", required=true, @OA\Schema(type="integer")),
 *   @OA\Response(
 *     response=200,
 *     description="User",
 *     @OA\JsonContent(type="object",
 *       @OA\Property(property="id", type="integer", example=1),
 *       @OA\Property(property="name", type="string", example="Jane Doe"),
 *       @OA\Property(property="email", type="string", example="jane@example.com"),
 *       @OA\Property(property="role", type="string", example="user"),
 *       @OA\Property(property="created_at", type="string", example="2025-01-01 12:00:00")
 *     )
 *   ),
 *   @OA\Response(response=404, description="Not found"),
 *   @OA\Response(response=500, description="Unexpected server error")
 * )
 */
protectedRoute('GET /users/@id:[0-9]+', function(string $id){
  $id = (int)$id;
  try {
    $user = Flight::usersService()->getById($id);
    if (!$user) { Flight::json(['error' => 'User not found'], 404); return; }
    apiRecord($user);
  } catch (Throwable $e) {
    apiError($e);
  }
});

/**
 * @OA\Get( security={{"bearerAuth":{}}},
 *   path="/users/by-email",
 *   tags={"users"},
 *   summary="Find user by email",
 *   @OA\Parameter(name="email", in="query", required=true, @OA\Schema(type="string", format="email", example="jane@example.com")),
 *   @OA\Response(response=200, description="User", @OA\JsonContent(type="object")),
 *   @OA\Response(response=404, description="Not found"),
 *   @OA\Response(response=400, description="Validation error"),
 *   @OA\Response(response=500, description="Unexpected server error")
 * )
 */
protectedRoute('GET /users/by-email', function(){
  try {
    $email = Flight::request()->query['email'] ?? '';
    if (!is_string($email) || !filter_var($email, FILTER_VALIDATE_EMAIL)) { Flight::json(['error' => 'A valid email is required'], 400); return; }
    $user = Flight::usersService()->findByEmail($email);
    apiRecord($user);
  } catch (Throwable $e) {
    apiError($e);
  }
});

/**
 * @OA\Post( security={{"bearerAuth":{}}},
 *   path="/users",
 *   tags={"users"},
 *   summary="Create user",
 *   @OA\RequestBody(required=true, @OA\JsonContent(
 *     required={"name","email","password"},
 *     @OA\Property(property="name", type="string", example="Jane Doe"),
 *     @OA\Property(property="email", type="string", format="email", example="jane@example.com"),
 *     @OA\Property(property="password", type="string", format="password", writeOnly=true),
 *     @OA\Property(property="role", type="string", example="user")
 *   )),
 *   @OA\Response(response=201, description="Created user"),
 *   @OA\Response(response=400, description="Validation error"),
 *   @OA\Response(response=500, description="Unexpected server error")
 * )
 */
protectedRoute('POST /users', function(){
  try {
    $data = apiBody();
    Flight::json(Flight::usersService()->create($data), 201);
  } catch (Throwable $e) {
    apiError($e);
  }
});

/**
 * @OA\Put( security={{"bearerAuth":{}}},
 *   path="/users/{id}",
 *   tags={"users"},
 *   summary="Update user",
 *   @OA\Parameter(name="id", in="path", required=true, @OA\Schema(type="integer")),
 *   @OA\RequestBody(required=true, @OA\JsonContent(
 *     @OA\Property(property="name", type="string", example="Jane Doe"),
 *     @OA\Property(property="email", type="string", format="email", example="jane@example.com"),
 *     @OA\Property(property="password", type="string", format="password", writeOnly=true),
 *     @OA\Property(property="role", type="string", example="admin")
 *   )),
 *   @OA\Response(response=200, description="Updated user"),
 *   @OA\Response(response=404, description="Not found"),
 *   @OA\Response(response=400, description="Validation error"),
 *   @OA\Response(response=500, description="Unexpected server error")
 * )
 */
protectedRoute('PUT /users/@id:[0-9]+', function(string $id){
  $id = (int)$id;
  try {
    $data = apiBody();
    apiRecord(Flight::usersService()->update($id, $data));
  } catch (Throwable $e) {
    apiError($e);
  }
});

/**
 * @OA\Delete( security={{"bearerAuth":{}}},
 *   path="/users/{id}",
 *   tags={"users"},
 *   summary="Delete user",
 *   @OA\Parameter(name="id", in="path", required=true, @OA\Schema(type="integer")),
 *   @OA\Response(response=200, description="Deleted"),
 *   @OA\Response(response=404, description="Not found"),
 *   @OA\Response(response=400, description="Invalid change"),
 *   @OA\Response(response=500, description="Unexpected server error")
 * )
 */
protectedRoute('DELETE /users/@id:[0-9]+', function(string $id){
  $id = (int)$id;
  try {
    apiRecord((Flight::usersService()->delete($id)) ? ['deleted' => 1] : null);
  } catch (Throwable $e) {
    apiError($e);
  }
});
