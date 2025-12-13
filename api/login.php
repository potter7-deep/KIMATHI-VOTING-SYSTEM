<?php
header('Content-Type: application/json');

$body = json_decode(file_get_contents('php://input'), true);
if(!$body){ http_response_code(400); echo json_encode(['ok'=>false, 'error'=>'Invalid JSON']); exit; }

$regno = isset($body['regno']) ? trim($body['regno']) : '';
$password = isset($body['password']) ? $body['password'] : '';

if($regno === '' || $password === ''){ http_response_code(400); echo json_encode(['ok'=>false, 'error'=>'Missing regno or password']); exit; }

$dbFile = __DIR__ . '/../data/users.php';
$users = file_exists($dbFile) ? include $dbFile : [];

$user = null;
foreach($users as $u){ if(strtolower($u['regno']) === strtolower($regno)){ $user = $u; break; } }
if(!$user){ http_response_code(401); echo json_encode(['ok'=>false, 'error'=>'No user with that registration number']); exit; }

$ok = password_verify($password, $user['passwordHash']);
if(!$ok){ http_response_code(401); echo json_encode(['ok'=>false, 'error'=>'Invalid password']); exit; }

echo json_encode(['ok'=>true, 'user'=> ['regno'=>$user['regno'], 'fullname'=>$user['fullname'], 'email'=>$user['email'], 'course'=>$user['course'], 'year'=>isset($user['year']) ? $user['year'] : '']]);
exit;
