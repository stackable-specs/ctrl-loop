import { runAdapter } from "../src/index.js";
import { modeSwitch } from "./rules/switch-mode.js";
import { observe } from "./rules/observe.js";

await runAdapter([modeSwitch, observe], { stateDir: ".ctrl-loop/sessions" });
