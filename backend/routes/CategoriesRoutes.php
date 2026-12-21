<?php
use OpenApi\Annotations as OA;
/**
 * Categories routes
 */

/**
 * @OA\Get(
 *   path="/categories",
 *   tags={"categories"},
 *   summary="List categories",
 *   @OA\Parameter(name="limit", in="query", @OA\Schema(type="integer", minimum=0, example=50)),
 *   @OA\Parameter(name="offset", in="query", @OA\Schema(type="integer", minimum=0, example=0)),
 *   @OA\Response(
 *     response=200,
 *     description="List of categories",
 *     @OA\JsonContent(type="array", @OA\Items(type="object",
 *       @OA\Property(property="id", type="integer", example=1),
 *       @OA\Property(property="name", type="string", example="Tech"),
 *       @OA\Property(property="created_at", type="string", example="2025-01-01 12:00:00")
 *     ))
 *   ),
 *   @OA\Response(response=500, description="Unexpected server error")
 * )
 */
publicRoute('GET /categories', function(){
  try {
    $q = Flight::request()->query;
    $limit = isset($q['limit']) ? max(0, (int)$q['limit']) : 50;
    $offset = isset($q['offset']) ? max(0, (int)$q['offset']) : 0;
    Flight::json(Flight::categoriesService()->listAll($limit, $offset));
  } catch (Throwable $e) {
    apiError($e);
  }
});

/**
 * @OA\Get(
 *   path="/categories/{id}",
 *   tags={"categories"},
 *   summary="Get category by id",
 *   @OA\Parameter(name="id", in="path", required=true, @OA\Schema(type="integer")),
 *   @OA\Response(response=200, description="Category", @OA\JsonContent(type="object")),
 *   @OA\Response(response=404, description="Not found"),
 *   @OA\Response(response=500, description="Unexpected server error")
 * )
 */
publicRoute('GET /categories/@id:[0-9]+', function(string $id){
  $id = (int)$id;
  try {
    $cat = Flight::categoriesService()->getById($id);
    if (!$cat) { Flight::json(['error' => 'Category not found'], 404); return; }
    apiRecord($cat);
  } catch (Throwable $e) {
    apiError($e);
  }
});

/**
 * @OA\Get(
 *   path="/categories/by-name",
 *   tags={"categories"},
 *   summary="Get category by name",
 *   @OA\Parameter(name="name", in="query", required=true, @OA\Schema(type="string", example="Tech")),
 *   @OA\Response(response=200, description="Category", @OA\JsonContent(type="object")),
 *   @OA\Response(response=404, description="Not found"),
 *   @OA\Response(response=400, description="Validation error"),
 *   @OA\Response(response=500, description="Unexpected server error")
 * )
 */
publicRoute('GET /categories/by-name', function(){
  try {
    $name = Flight::request()->query['name'] ?? null;
    if (!is_string($name) || trim($name) === '') { Flight::json(['error' => 'name is required'], 400); return; }
    $cat = Flight::categoriesService()->getByName(trim($name));
    apiRecord($cat);
  } catch (Throwable $e) {
    apiError($e);
  }
});

/**
 * @OA\Post( security={{"bearerAuth":{}}},
 *   path="/categories",
 *   tags={"categories"},
 *   summary="Create category",
 *   @OA\RequestBody(required=true, @OA\JsonContent(
 *     required={"name"},
 *     @OA\Property(property="name", type="string", example="Tech")
 *   )),
 *   @OA\Response(response=201, description="Created category"),
 *   @OA\Response(response=400, description="Validation error"),
 *   @OA\Response(response=500, description="Unexpected server error")
 * )
 */
protectedRoute('POST /categories', function(){
  try {
    $data = apiBody();
    Flight::json(Flight::categoriesService()->create($data), 201);
  } catch (Throwable $e) {
    apiError($e);
  }
});

/**
 * @OA\Put( security={{"bearerAuth":{}}},
 *   path="/categories/{id}",
 *   tags={"categories"},
 *   summary="Update category",
 *   @OA\Parameter(name="id", in="path", required=true, @OA\Schema(type="integer")),
 *   @OA\RequestBody(required=true, @OA\JsonContent(
 *     @OA\Property(property="name", type="string", example="Tech & Gadgets")
 *   )),
 *   @OA\Response(response=200, description="Updated category"),
 *   @OA\Response(response=404, description="Not found"),
 *   @OA\Response(response=400, description="Validation error"),
 *   @OA\Response(response=500, description="Unexpected server error")
 * )
 */
protectedRoute('PUT /categories/@id:[0-9]+', function(string $id){
  $id = (int)$id;
  try {
    $data = apiBody();
    apiRecord(Flight::categoriesService()->update($id, $data));
  } catch (Throwable $e) {
    apiError($e);
  }
});

/**
 * @OA\Delete( security={{"bearerAuth":{}}},
 *   path="/categories/{id}",
 *   tags={"categories"},
 *   summary="Delete category",
 *   @OA\Parameter(name="id", in="path", required=true, @OA\Schema(type="integer")),
 *   @OA\Response(response=200, description="Deleted"),
 *   @OA\Response(response=404, description="Not found"),
 *   @OA\Response(response=400, description="Invalid change"),
 *   @OA\Response(response=500, description="Unexpected server error")
 * )
 */
protectedRoute('DELETE /categories/@id:[0-9]+', function(string $id){
  $id = (int)$id;
  try {
    apiRecord((Flight::categoriesService()->delete($id)) ? ['deleted' => 1] : null);
  } catch (Throwable $e) {
    apiError($e);
  }
});
