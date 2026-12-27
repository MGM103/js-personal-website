/**********************************************************************
 * Initialiser
 **********************************************************************/
export function initialiseDialog(dialog) {
	if (!dialog) return;

	dialog.addEventListener("click", (event) => {
		if (event.target === dialog) dialog.close();
	});

	// Declarative invoker commands are not supported everywhere yet. Attaching
	// the fallback unconditionally would close the dialog in JS first and make
	// the browser's own close command warn that it is already closed.
	if (!("command" in HTMLButtonElement.prototype) && dialog.id) {
		const selector = `button[command="close"][commandfor="${dialog.id}"]`;
		const buttons = new Set([
			...dialog.querySelectorAll(selector),
			...document.querySelectorAll(selector),
		]);

		for (const button of buttons) {
			button.addEventListener("click", () => dialog.close());
		}
	}
}
