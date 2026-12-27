import { initialiseDialog } from "./dialog.js";

/**********************************************************************
 * Data
 **********************************************************************/
function getNavLinks(header) {
	const links = [];

	for (const link of header.querySelectorAll(".nav-links a")) {
		links.push({
			label: link.textContent.trim(),
			href: link.getAttribute("href"),
			external: false,
			current: link.getAttribute("aria-current") === "page",
		});
	}

	for (const link of header.querySelectorAll(".external-links a")) {
		links.push({
			label:
				link.getAttribute("aria-label") ||
				link.getAttribute("title") ||
				link.textContent.trim(),
			href: link.getAttribute("href"),
			external: true,
			current: false,
		});
	}

	return links;
}

/**********************************************************************
 * Rendering
 **********************************************************************/
function renderTrigger() {
	const button = document.createElement("button");

	button.type = "button";
	button.className = "mobile-nav-trigger brand-mark";
	button.setAttribute("aria-label", "Open navigation menu");
	button.setAttribute("aria-haspopup", "dialog");
	button.setAttribute("aria-controls", "mobile-nav-modal");
	button.innerHTML = "M<sup>2</sup>";

	return button;
}

function renderNavItem({ label, href, external, current }) {
	const item = document.createElement("li");
	const link = document.createElement("a");

	link.href = href;
	link.textContent = label;

	if (external) {
		link.target = "_blank";
		link.rel = "noopener";
	}

	if (current) link.setAttribute("aria-current", "page");

	item.append(link);
	return item;
}

function renderDialog(links) {
	const dialog = document.createElement("dialog");
	const nav = document.createElement("nav");
	const list = document.createElement("ul");
	const closeButton = document.createElement("button");

	dialog.id = "mobile-nav-modal";
	dialog.className = "mobile-nav-modal";
	dialog.setAttribute("aria-label", "Navigation");

	list.className = "mobile-nav-list";
	list.append(...links.map((link) => renderNavItem(link)));

	nav.append(list);

	closeButton.type = "button";
	closeButton.className = "outline-btn mobile-nav-close";
	closeButton.textContent = "Close";
	closeButton.setAttribute("command", "close");
	closeButton.setAttribute("commandfor", dialog.id);

	dialog.append(nav, closeButton);
	return dialog;
}

/**********************************************************************
 * Initialiser
 **********************************************************************/
export function initialiseMobileNav() {
	const header = document.querySelector("body > header");
	if (!header) return;

	const links = getNavLinks(header);
	const mobileNavTrigger = renderTrigger();
	const mobileNavDialog = renderDialog(links);

	let pushedHistoryEntry = false;

	function openNav() {
		if (mobileNavDialog.open) return;

		// One history entry backs the open menu, so the browser Back button
		// dismisses it like any other layer.
		history.pushState({ mobileNav: true }, "");
		pushedHistoryEntry = true;

		mobileNavDialog.showModal();
	}

	function onDialogClose() {
		if (!pushedHistoryEntry) return;

		pushedHistoryEntry = false;
		history.back();
	}

	function onPopState() {
		if (!mobileNavDialog.open) return;

		// The history entry is being consumed by this pop, so closing the dialog
		// must not pop another one.
		pushedHistoryEntry = false;
		mobileNavDialog.close();
	}

	// The trigger replaces the navbar, so it belongs before the page content
	// in the reading and tab order as well as in the bottom-right corner.
	document.body.prepend(mobileNavTrigger);
	document.body.append(mobileNavDialog);

	initialiseDialog(mobileNavDialog);

	mobileNavTrigger.addEventListener("click", openNav);
	mobileNavDialog.addEventListener("close", onDialogClose);
	window.addEventListener("popstate", onPopState);

	// Opening the menu on a phone and widening the window would otherwise
	// leave a mobile-only menu on top of the desktop navbar.
	const desktopQuery = window.matchMedia("(width > 768px)");

	desktopQuery.addEventListener("change", (event) => {
		if (event.matches) mobileNavDialog.close();
	});
}
