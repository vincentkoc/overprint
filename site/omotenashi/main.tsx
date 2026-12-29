import { render } from "solid-js/web";
import { OmotenashiApp } from "./components/OmotenashiApp";

const mount = document.getElementById("root");
if (mount) {
  render(() => <OmotenashiApp />, mount);
}
