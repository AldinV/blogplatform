<?php
ini_set('display_errors', '0');
require __DIR__ . '/../../../vendor/autoload.php';

$openapi = \OpenApi\Generator::scan([
  __DIR__ . '/doc_setup.php',
  __DIR__ . '/../../../routes',
]);

// This Swagger UI expects a server path starting at the web root.
$openapi->servers[0]->url = str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'], 4));

header('Content-Type: application/json');
echo $openapi->toJson();
