/**********************************************************************
 * Initialiser
 **********************************************************************/
export function initialiseNavbar() {
	const header = document.querySelector("body > header");
	if (!header) return;

	function syncHeaderBlur() {
		header.classList.toggle("is-scrolled", window.scrollY > 0);
	}

	window.addEventListener("scroll", syncHeaderBlur, { passive: true });

	syncHeaderBlur();
}
