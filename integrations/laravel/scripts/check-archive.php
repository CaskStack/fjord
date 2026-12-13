<?php

$archive = new PharData(__DIR__.'/../release/fjord-blade.tar');
$required = ['composer.json', 'LICENSE', 'README.md', 'src/FjordServiceProvider.php'];
foreach (glob(__DIR__.'/../resources/views/components/*.blade.php') as $view) {
    $required[] = 'resources/views/components/'.basename($view);
}
foreach ($required as $path) {
    if (!isset($archive[$path]) || $archive[$path]->getContent() !== file_get_contents(__DIR__.'/../'.$path)) {
        throw new RuntimeException("Missing or outdated archive member $path");
    }
}
foreach (new RecursiveIteratorIterator($archive) as $file) {
    if (!preg_match('~^phar://.+/fjord-blade\.tar/(?:src/|resources/|examples/|composer\.json$|LICENSE$|README\.md$)~', $file->getPathname())) {
        throw new RuntimeException("Unexpected archive member ".$file->getPathname());
    }
}
echo "Verified ".count($required)." required files in the Composer archive.\n";
