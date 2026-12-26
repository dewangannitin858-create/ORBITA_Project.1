const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const skillRoot = path.resolve(__dirname, "..");
const repositoryRoot = path.resolve(skillRoot, "..");
const archivePath = path.join(repositoryRoot, "orbita-skill.zip");

function copyDirectory(source, destination) {
    fs.mkdirSync(destination, { recursive: true });
    for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
        if (entry.name === "node_modules") {
            continue;
        }

        const sourcePath = path.join(source, entry.name);
        const destinationPath = path.join(destination, entry.name);
        if (entry.isDirectory()) {
            copyDirectory(sourcePath, destinationPath);
        } else if (entry.isFile()) {
            fs.copyFileSync(sourcePath, destinationPath);
        }
    }
}

function main() {
    const stagingPath = fs.mkdtempSync(path.join(os.tmpdir(), "orbita-skill-package-"));
    const powerShell = process.platform === "win32" ? "powershell.exe" : "pwsh";

    try {
        for (const fileName of ["SKILL.md", "package.json", "package-lock.json"]) {
            fs.copyFileSync(path.join(skillRoot, fileName), path.join(stagingPath, fileName));
        }
        copyDirectory(path.join(skillRoot, "scripts"), path.join(stagingPath, "scripts"));
        fs.mkdirSync(path.join(stagingPath, "references"), { recursive: true });
        fs.copyFileSync(
            path.join(skillRoot, "references", "satellites.json"),
            path.join(stagingPath, "references", "satellites.json")
        );

        const command = [
            "$ErrorActionPreference = 'Stop';",
            "Add-Type -AssemblyName System.IO.Compression;",
            "$stream = [System.IO.File]::Open($env:ORBITA_ARCHIVE_PATH, [System.IO.FileMode]::Create, [System.IO.FileAccess]::ReadWrite, [System.IO.FileShare]::None);",
            "$archive = [System.IO.Compression.ZipArchive]::new($stream, [System.IO.Compression.ZipArchiveMode]::Create);",
            "try {",
            "  Get-ChildItem -LiteralPath $env:ORBITA_STAGE_PATH -Recurse -File | ForEach-Object {",
            "    $entryName = $_.FullName.Substring($env:ORBITA_STAGE_PATH.TrimEnd([System.IO.Path]::DirectorySeparatorChar).Length + 1).Replace('\\', '/');",
            "    $entry = $archive.CreateEntry($entryName, [System.IO.Compression.CompressionLevel]::Optimal);",
            "    $inputFile = [System.IO.File]::OpenRead($_.FullName);",
            "    try { $output = $entry.Open(); try { $inputFile.CopyTo($output) } finally { $output.Dispose() } } finally { $inputFile.Dispose() }",
            "  }",
            "} finally { $archive.Dispose() }"
        ].join(" ");
        const result = spawnSync(powerShell, ["-NoProfile", "-NonInteractive", "-Command", command], {
            env: {
                ...process.env,
                ORBITA_STAGE_PATH: stagingPath,
                ORBITA_ARCHIVE_PATH: archivePath
            },
            stdio: "inherit",
            windowsHide: true
        });

        if (result.error) {
            throw result.error;
        }
        if (result.status !== 0) {
            throw new Error(`ZIP creation failed with exit code ${result.status}`);
        }

        console.log(`Created ${archivePath} (${fs.statSync(archivePath).size} bytes)`);
    } finally {
        fs.rmSync(stagingPath, { recursive: true, force: true });
    }
}

try {
    main();
} catch (error) {
    console.error(`Failed to package ORBITA skill: ${error.message}`);
    process.exitCode = 1;
}
