# Components compiled into Pyodide 0.27.7

`pyodide.asm.wasm` and `pyodide.asm.js` are Pyodide's build of CPython for WebAssembly. Besides
Pyodide itself (`LICENSE`, MPL-2.0) and CPython with its standard library (`PYTHON-LICENSE`, PSF
License Agreement), the build links these libraries, each under its own permissive licence:

| Component | Licence | Where its licence text is published |
| --- | --- | --- |
| Emscripten runtime and its libc (musl) and libc++ / libc++abi | MIT or University of Illinois/NCSA (Emscripten); MIT (musl); Apache-2.0 with LLVM exception (libc++) | https://github.com/emscripten-core/emscripten/blob/main/LICENSE |
| zlib | zlib licence | https://zlib.net/zlib_license.html |
| bzip2 / libbzip2 | bzip2 licence (BSD-style) | https://sourceware.org/bzip2/ |
| libffi | MIT | https://github.com/libffi/libffi/blob/master/LICENSE |
| expat (for `xml.parsers.expat`) | MIT | https://github.com/libexpat/libexpat/blob/master/expat/COPYING |
| mpdecimal (for `decimal`) | BSD 2-Clause | https://www.bytereef.org/mpdecimal/ |
| HACL* (CPython's built-in hashes) | MIT or Apache-2.0 | https://github.com/hacl-star/hacl-star |

The `sqlite3`, `ssl` (OpenSSL), `lzma` and `hashlib` extension packages are separate Pyodide packages that
this site does not ship or download (only the files above are vendored).

Pyodide's own list of what it builds and links is in its source tree
(https://github.com/pyodide/pyodide, `cpython/Makefile` and `Makefile.envs`, release 0.27.7). These files are
served unmodified. SZUGAR does not change or redistribute any of these components separately.
