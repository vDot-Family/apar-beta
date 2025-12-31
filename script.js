import createGhcWasmJsffi from './ghc_wasm_jsffi.js';
import { WASI, File, OpenFile, ConsoleStdout} from "https://cdn.jsdelivr.net/npm/@bjorn3/browser_wasi_shim@0.4.2/dist/index.js";

const fds = [
    new OpenFile(new File([])),
    ConsoleStdout.lineBuffered(msg => console.log(msg)),
    ConsoleStdout.lineBuffered(msg => console.error(msg)),
]

const wasi = new WASI([], [], []);

let exportedFunctions = null;
const exportsProxy = new Proxy({}, {
  get: (_, property) => {
    if (!exportedFunctions) {
      throw new Error('WASM exports not initialized when accessing ' + String(property));
    }
    return exportedFunctions[property];
  }
});

const wasm_ffi = createGhcWasmJsffi(exportsProxy);

async function init(path) {
	const wasm = await WebAssembly.instantiateStreaming(
		fetch(path),{
			ghc_wasm_jsffi: wasm_ffi,
			wasi_snapshot_preview1: wasi.wasiImport,
		});
	
	wasi.inst = wasm.instance
	
	await wasm.instance.exports._initialize();

	//await wasm.instance.exports.hs_init();
	exportedFunctions = wasm.instance.exports;
	return wasm.instance.exports;
}

const n = await init("apar-lib.wasm");

export async function parse_arabic(to_parse) {
	return await n.hs_arabic_parse(to_parse)
}

//document.getElementById("run_parse").addEventListener("click", async () => {
//	const i = document.getElementById("parse_input").value;
//	const t = await parse_arabic(i);
//	document.getElementById("parse_result").innerHTML = t
//})

document.getElementById("apar-input").addEventListener("input", async () => {
	const i = document.getElementById("apar-input").value;
	const t = await parse_arabic(i);
	const r = document.getElementById("apar-result");
	r.innerHTML = t;
	r.classList.add("apar-copy");
})

document.getElementById("apar-result").
addEventListener("click", () => {
	const t = document.getElementById("apar-result");
	t.classList.remove("apar-copy")
	navigator.clipboard.writeText(t.innerHTML)
});

//console.log(n.fac(6))
//console.log(await n.hs_arabic_parse("'AnA"))
