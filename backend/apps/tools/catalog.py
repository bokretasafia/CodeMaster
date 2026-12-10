LIBRARIES = {
    "python": [
        {"name": "requests", "purpose": "HTTP client for calling APIs", "install": "pip install requests", "example": "import requests\nr = requests.get('https://api.github.com')\nprint(r.status_code)"},
        {"name": "numpy", "purpose": "Fast numerical arrays", "install": "pip install numpy", "example": "import numpy as np\na = np.array([1, 2, 3])\nprint(a.mean())"},
        {"name": "pandas", "purpose": "Tables and data analysis", "install": "pip install pandas", "example": "import pandas as pd\ndf = pd.DataFrame({'x': [1, 2, 3]})\nprint(df['x'].sum())"},
        {"name": "sqlite3", "purpose": "Built-in SQL database", "install": "(built in)", "example": "import sqlite3\ncon = sqlite3.connect(':memory:')\ncon.execute('create table t(x)')\nprint(con.execute('select count(*) from t').fetchone())"},
        {"name": "pytest", "purpose": "Unit testing", "install": "pip install pytest", "example": "def test_add():\n    assert 1 + 1 == 2"},
    ],
    "javascript": [
        {"name": "axios", "purpose": "HTTP client", "install": "npm install axios", "example": "const axios = require('axios');\naxios.get('https://api.github.com').then(r => console.log(r.status));"},
        {"name": "express", "purpose": "Web server framework", "install": "npm install express", "example": "const app = require('express')();\napp.get('/', (req, res) => res.send('Hi'));\napp.listen(3000);"},
        {"name": "lodash", "purpose": "Utility functions", "install": "npm install lodash", "example": "const _ = require('lodash');\nconsole.log(_.chunk([1,2,3,4], 2));"},
        {"name": "jest", "purpose": "Unit testing", "install": "npm install --save-dev jest", "example": "test('adds', () => {\n  expect(1 + 1).toBe(2);\n});"},
    ],
    "java": [
        {"name": "Gson", "purpose": "JSON (de)serialisation", "install": "Maven: com.google.code.gson:gson", "example": "Gson gson = new Gson();\nString json = gson.toJson(Map.of(\"a\", 1));"},
        {"name": "JUnit 5", "purpose": "Unit testing", "install": "Maven: org.junit.jupiter:junit-jupiter", "example": "@Test\nvoid adds() {\n    assertEquals(2, 1 + 1);\n}"},
        {"name": "java.net.http", "purpose": "Built-in HTTP client", "install": "(built in, Java 11+)", "example": "HttpClient c = HttpClient.newHttpClient();\nHttpRequest r = HttpRequest.newBuilder(URI.create(\"https://api.github.com\")).build();\nSystem.out.println(c.send(r, BodyHandlers.ofString()).statusCode());"},
    ],
    "cpp": [
        {"name": "STL <algorithm>", "purpose": "Sorting, searching, transforming", "install": "(built in)", "example": "#include <algorithm>\n#include <vector>\nstd::vector<int> v{3,1,2};\nstd::sort(v.begin(), v.end());"},
        {"name": "fmt", "purpose": "Modern formatting", "install": "vcpkg install fmt", "example": "#include <fmt/core.h>\nfmt::print(\"Hello {}!\\n\", \"world\");"},
        {"name": "GoogleTest", "purpose": "Unit testing", "install": "vcpkg install gtest", "example": "TEST(MathTest, Adds) {\n    EXPECT_EQ(2, 1 + 1);\n}"},
    ],
    "kotlin": [
        {"name": "kotlinx.coroutines", "purpose": "Asynchronous programming", "install": "implementation(\"org.jetbrains.kotlinx:kotlinx-coroutines-core\")", "example": "runBlocking {\n    launch { delay(100); println(\"World\") }\n    println(\"Hello\")\n}"},
        {"name": "Ktor", "purpose": "HTTP client/server", "install": "implementation(\"io.ktor:ktor-client-core\")", "example": "val client = HttpClient()\nprintln(client.get(\"https://api.github.com\").status)"},
        {"name": "kotlinx.serialization", "purpose": "JSON", "install": "plugin kotlinx-serialization", "example": "@Serializable data class User(val name: String)\nprintln(Json.encodeToString(User(\"Ada\")))"},
    ],
    "php": [
        {"name": "Composer", "purpose": "Dependency manager", "install": "composer require vendor/package", "example": "require 'vendor/autoload.php';"},
        {"name": "Guzzle", "purpose": "HTTP client", "install": "composer require guzzlehttp/guzzle", "example": "$client = new GuzzleHttp\\Client();\n$res = $client->get('https://api.github.com');\necho $res->getStatusCode();"},
        {"name": "PHPUnit", "purpose": "Unit testing", "install": "composer require --dev phpunit/phpunit", "example": "public function testAdds() {\n    $this->assertEquals(2, 1 + 1);\n}"},
        {"name": "PDO", "purpose": "Built-in database access", "install": "(built in)", "example": "$pdo = new PDO('sqlite::memory:');\n$pdo->exec('create table t(x)');"},
    ],
}
PRESETS = [
    {"name": "JSONPlaceholder – list posts", "method": "GET", "url": "https://jsonplaceholder.typicode.com/posts?_limit=3", "body": ""},
    {"name": "JSONPlaceholder – create post", "method": "POST", "url": "https://jsonplaceholder.typicode.com/posts", "headers": {"Content-Type": "application/json"}, "body": "{\"title\":\"Hello\",\"body\":\"From CodeMaster\",\"userId\":1}"},
    {"name": "GitHub – public user", "method": "GET", "url": "https://api.github.com/users/octocat", "body": ""},
    {"name": "Open-Meteo – weather in Algiers", "method": "GET", "url": "https://api.open-meteo.com/v1/forecast?latitude=36.75&longitude=3.06&current_weather=true", "body": ""},
]
