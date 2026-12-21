<?php
use OpenApi\Annotations as OA;

/**
 * @OA\Info(title="Blog Platform API", version="1.0.0", description="Bearer routes require an administrator except profile access and posting a comment, which accept any signed-in user.")
 * @OA\SecurityScheme(securityScheme="bearerAuth", type="http", scheme="bearer", bearerFormat="JWT")
 * @OA\Server(url="../../../", description="Current API server")
 */
