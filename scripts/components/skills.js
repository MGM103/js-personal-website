/**********************************************************************
 * Data
 **********************************************************************/
import { skillsContent } from "./skills.data.js";

/**********************************************************************
 * DOM Elements
 **********************************************************************/
// Menu
let activeCategory = "frontend";
const skillsSidePanel = document.getElementById("skills-side-panel");
const mobileBubble = skillsSidePanel.querySelector(".mobile-bubble");
const categoryButtons = [...skillsSidePanel.querySelectorAll(".menu-btn")];
const categories = categoryButtons.map((button) => button.dataset.target);
const swipeIndicator = document.querySelector(".skills-swipe-indicator");

function createSwipeArrow(direction) {
	const arrow = document.createElement("span");
	const path =
		direction === "left" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7";

	arrow.className = `swipe-arrow swipe-arrow--${direction}`;
	arrow.innerHTML = `
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="${path}" />
    </svg>
  `;

	return arrow;
}

const swipeArrows = {
	left: createSwipeArrow("left"),
	right: createSwipeArrow("right"),
};
swipeIndicator.append(swipeArrows.left, swipeArrows.right);

// Icon grid
const ICON_SPRITE = "/assets/icons.svg";
const skillsContainer = document.querySelector(".skills-container");
const mobileQuery = window.matchMedia("(max-width: 768px)");
const prefersReducedMotion = window.matchMedia(
	"(prefers-reduced-motion: reduce)",
);

// Modal
const skillModal = document.getElementById("skill-modal");
const skillModalTitleEl = document.getElementById("skill-title");
const skillModalContentEl = document.getElementById("skill-content");
const skillIconEl = document.getElementById("skill-icon");

/**********************************************************************
 * Rendering
 **********************************************************************/
function getIcon(skillId) {
	return `
    <svg
      class="skill-icon"
      aria-hidden="true"
      focusable="false"
    >
      <use href="${ICON_SPRITE}#${skillId}"></use>
    </svg>
    <div id="icon-reflection"></div>
  `;
}

function renderSkillButton(skill) {
	const button = document.createElement("button");

	button.type = "button";
	button.className = "ghost-btn";
	button.dataset.skill = skill.id;
	button.title = skill.title;
	button.setAttribute("aria-label", skill.title);

	button.innerHTML = getIcon(skill.id);

	return button;
}

function renderSkillCategory(category) {
	skillsContainer.replaceChildren();

	for (const skill of skillsContent[category]) {
		skillsContainer.append(renderSkillButton(skill));
	}
}

function updateSwipeIndicator() {
	const activeIndex = categories.indexOf(activeCategory);

	// Arrows point towards the neighbouring category. The left arrow is for
	// moving back and the right arrow is for moving forward.
	swipeArrows.left.classList.toggle(
		"swipe-arrow--inactive",
		activeIndex === 0,
	);
	swipeArrows.right.classList.toggle(
		"swipe-arrow--inactive",
		activeIndex === categories.length - 1,
	);
}

function animateCategoryChange(direction) {
	if (prefersReducedMotion.matches || !skillsContainer.animate) return;

	// The incoming grid enters from the side the content is moving from.
	skillsContainer.animate(
		[
			{ opacity: 0, transform: `translateX(${direction * 24}px)` },
			{ opacity: 1, transform: "translateX(0)" },
		],
		{ duration: 200, easing: "ease-out" },
	);
}

function setCategory(category, direction = 0) {
	if (!categories.includes(category)) return;

	const changed = category !== activeCategory;
	activeCategory = category;

	for (const button of categoryButtons) {
		button.classList.toggle("active", button.dataset.target === category);
	}

	updateBubble();
	updateSwipeIndicator();
	renderSkillCategory(category);

	if (changed && direction) animateCategoryChange(direction);
}

function renderSkillModal(skill) {
	skillModalTitleEl.textContent = skill.title;
	skillModalContentEl.innerHTML = skill.description;

	skillIconEl.innerHTML = getIcon(skill.id);

	skillModal.showModal();
}

// Active-tab bubble (mobile only)
let bubblePlaced = false;

// The bubble is display: none above the mobile breakpoint, so the breakpoint
// itself stays in CSS instead of being duplicated here.
function bubbleIsVisible() {
	return getComputedStyle(mobileBubble).display !== "none";
}

function updateBubble() {
	const activeButton = skillsSidePanel.querySelector(".menu-btn.active");

	if (!activeButton || !bubbleIsVisible()) {
		mobileBubble.style.removeProperty("height");
		mobileBubble.style.removeProperty("transform");
		mobileBubble.style.removeProperty("width");
		bubblePlaced = false;
		return;
	}

	const panelBox = skillsSidePanel.getBoundingClientRect();
	const buttonBox = activeButton.getBoundingClientRect();
	const snap = !bubblePlaced;

	if (snap) mobileBubble.classList.add("mobile-bubble--instant");

	// The bubble is positioned against the panel's padding box, so the panel
	// border has to be discounted from the viewport-based rects.
	mobileBubble.style.width = `${buttonBox.width}px`;
	mobileBubble.style.height = `${buttonBox.height}px`;
	mobileBubble.style.transform = `translate(${
		buttonBox.left - panelBox.left - skillsSidePanel.clientLeft
	}px, ${buttonBox.top - panelBox.top - skillsSidePanel.clientTop}px)`;

	if (snap) {
		// Flush the snapped position before transitions are re-enabled.
		void mobileBubble.offsetWidth;
		mobileBubble.classList.remove("mobile-bubble--instant");
	}

	bubblePlaced = true;
}

/**********************************************************************
 * Event Handlers
 **********************************************************************/

function onCategoryClick(event) {
	const button = event.target.closest("button");
	if (!button) return;

	const category = button.dataset.target;
	if (!category) return;

	setCategory(category);
}

// Horizontal swipe on the icon grid (mobile only). A click is suppressed after
// a swipe so releasing over an icon does not open its modal.
let swipeState = null;
let suppressSkillClick = false;

function onSwipeStart(event) {
	if (!mobileQuery.matches || event.pointerType === "mouse") return;
	if (swipeState) return;

	swipeState = {
		pointerId: event.pointerId,
		startX: event.clientX,
		startY: event.clientY,
		startedAt: event.timeStamp,
		axis: null,
		offset: 0,
	};
}

function onSwipeMove(event) {
	if (!swipeState || event.pointerId !== swipeState.pointerId) return;

	const dx = event.clientX - swipeState.startX;
	const dy = event.clientY - swipeState.startY;

	if (!swipeState.axis) {
		if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;

		// Let vertical gestures scroll the page untouched.
		if (Math.abs(dy) >= Math.abs(dx)) {
			swipeState.axis = "y";
			return;
		}

		swipeState.axis = "x";
	}

	if (swipeState.axis !== "x") return;

	const activeIndex = categories.indexOf(activeCategory);
	const blocked =
		(dx > 0 && activeIndex === 0) ||
		(dx < 0 && activeIndex === categories.length - 1);
	const offset = dx * (blocked ? 0.2 : 0.45);

	swipeState.offset = offset;
	skillsContainer.style.transform = `translateX(${offset}px)`;
}

function onSwipeEnd(event) {
	if (!swipeState || event.pointerId !== swipeState.pointerId) return;

	const state = swipeState;
	swipeState = null;

	if (state.axis !== "x") {
		skillsContainer.style.removeProperty("transform");
		return;
	}

	const dx = event.clientX - state.startX;
	const elapsed = event.timeStamp - state.startedAt;
	const threshold = Math.min(64, (skillsContainer.clientWidth || 320) * 0.18);
	const flick = elapsed < 300 && Math.abs(dx) >= 24;
	const activeIndex = categories.indexOf(activeCategory);
	let nextIndex = activeIndex;

	if (
		event.type !== "pointercancel" &&
		mobileQuery.matches &&
		(flick || Math.abs(dx) >= threshold)
	) {
		nextIndex =
			dx < 0
				? Math.min(activeIndex + 1, categories.length - 1)
				: Math.max(activeIndex - 1, 0);
	}

	const direction = Math.sign(nextIndex - activeIndex);

	skillsContainer.style.removeProperty("transform");

	if (Math.abs(dx) > 8) {
		suppressSkillClick = true;
		setTimeout(() => {
			suppressSkillClick = false;
		}, 50);
	}

	if (direction) {
		setCategory(categories[nextIndex], direction);
	} else if (state.offset && !prefersReducedMotion.matches) {
		skillsContainer.animate(
			[
				{ transform: `translateX(${state.offset}px)` },
				{ transform: "translateX(0)" },
			],
			{ duration: 160, easing: "ease-out" },
		);
	}
}

function onSkillClick(event) {
	if (suppressSkillClick) {
		suppressSkillClick = false;
		return;
	}

	const button = event.target.closest("button");
	if (!button) return;

	const skill = skillsContent[activeCategory].find(
		(skill) => skill.id === button.dataset.skill,
	);

	if (!skill) return;

	renderSkillModal(skill);
}

/**********************************************************************
 * Initialiser
 **********************************************************************/
export function initialiseSkills() {
	skillsSidePanel.addEventListener("click", onCategoryClick);
	skillsContainer.addEventListener("click", onSkillClick);
	skillsContainer.addEventListener("pointerdown", onSwipeStart);
	window.addEventListener("pointermove", onSwipeMove);
	window.addEventListener("pointerup", onSwipeEnd);
	window.addEventListener("pointercancel", onSwipeEnd);

	skillModal.addEventListener("click", (event) => {
		if (event.target === skillModal) skillModal.close();
	});

	renderSkillCategory(activeCategory);
	updateSwipeIndicator();

	// Keep the bubble aligned through layout changes that don't involve a click
	// (breakpoint switches, rotation) and late-loading webfonts.
	new ResizeObserver(updateBubble).observe(skillsSidePanel);
	document.fonts?.ready.then(updateBubble);
	updateBubble();
}
