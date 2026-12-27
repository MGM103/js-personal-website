/**********************************************************************
 * Data
 **********************************************************************/
import { initialiseDialog } from "./dialog.js";
import { skillsContent } from "./skills.data.js";

const ICON_SPRITE = new URL("../../assets/icons.svg", import.meta.url).href;
const UI_ICON_SPRITE = new URL("../../assets/ui-icons.svg", import.meta.url)
	.href;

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
  `;
}

function createSwipeArrow(direction) {
	const arrow = document.createElement("span");

	arrow.className = `swipe-arrow swipe-arrow--${direction}`;
	arrow.innerHTML = `
    <svg aria-hidden="true" focusable="false">
      <use href="${UI_ICON_SPRITE}#chevron-${direction}"></use>
    </svg>
  `;

	return arrow;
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

function renderDescriptionParagraph(paragraph) {
	const p = document.createElement("p");

	if (typeof paragraph === "string") {
		p.append(document.createTextNode(paragraph));
		return p;
	}

	for (const part of paragraph) {
		if (typeof part === "string") {
			p.append(document.createTextNode(part));
			continue;
		}

		const link = document.createElement("a");
		link.href = part.href;
		link.target = "_blank";
		link.rel = "noopener";
		link.textContent = part.text;
		p.append(link);
	}

	return p;
}

/**********************************************************************
 * Initialiser
 **********************************************************************/
export function initialiseSkills() {
	const skillsSidePanel = document.getElementById("skills-side-panel");
	const skillsContainer = document.querySelector(".skills-container");
	const skillModal = document.getElementById("skill-modal");

	if (!skillsSidePanel || !skillsContainer || !skillModal) return;

	const mobileBubble = skillsSidePanel.querySelector(".mobile-bubble");
	const categoryButtons = [...skillsSidePanel.querySelectorAll(".menu-btn")];
	const categories = categoryButtons.map((button) => button.dataset.target);
	const swipeIndicator = document.querySelector(".skills-swipe-indicator");

	const skillModalTitleEl = document.getElementById("skill-title");
	const skillModalContentEl = document.getElementById("skill-content");
	const skillIconEl = document.getElementById("skill-icon");

	const mobileQuery = window.matchMedia("(width <= 768px)");
	const prefersReducedMotion = window.matchMedia(
		"(prefers-reduced-motion: reduce)",
	);

	const swipeArrows = swipeIndicator
		? {
				left: createSwipeArrow("left"),
				right: createSwipeArrow("right"),
			}
		: null;

	if (swipeArrows) swipeIndicator.append(swipeArrows.left, swipeArrows.right);

	let activeCategory = "frontend";
	let bubblePlaced = false;
	let swipeState = null;
	let suppressSkillClick = false;
	const skillTapAnimations = new WeakMap();

	function renderSkillCategory(category) {
		skillsContainer.replaceChildren();

		for (const skill of skillsContent[category]) {
			skillsContainer.append(renderSkillButton(skill));
		}
	}

	function updateSwipeIndicator() {
		if (!swipeArrows) return;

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
			const isActive = button.dataset.target === category;
			button.classList.toggle("active", isActive);
			button.setAttribute("aria-pressed", String(isActive));
		}

		updateBubble();
		updateSwipeIndicator();
		renderSkillCategory(category);

		if (changed && direction) animateCategoryChange(direction);
	}

	function renderSkillModal(skill) {
		skillModalTitleEl.textContent = skill.title;
		skillModalContentEl.replaceChildren(
			...skill.description.map(renderDescriptionParagraph),
		);

		skillIconEl.innerHTML = getIcon(skill.id);

		skillModal.showModal();
	}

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

	function onCategoryClick(event) {
		const button = event.target.closest("button");
		if (!button) return;

		const category = button.dataset.target;
		if (!category) return;

		const direction = mobileQuery.matches
			? Math.sign(
					categories.indexOf(category) - categories.indexOf(activeCategory),
				)
			: 0;

		setCategory(category, direction);
	}

	// Horizontal swipe on the icon grid (mobile only). A click is suppressed after
	// a swipe so releasing over an icon does not open its modal.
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

	function animateSkillTap(button) {
		if (prefersReducedMotion.matches) return;

		const svg = button.querySelector("svg");
		if (!svg?.animate) return;

		skillTapAnimations.get(svg)?.cancel();

		const glowShadow = getComputedStyle(button)
			.getPropertyValue("--glow-shadow")
			.trim();
		const glowFilter = glowShadow
			? `drop-shadow(${glowShadow})`
			: "drop-shadow(0 0 0 transparent)";

		const animation = svg.animate(
			[
				{ transform: "scale(0.88)", filter: glowFilter },
				{ offset: 0.35, transform: "scale(1.03)", filter: glowFilter },
				{
					transform: "scale(1)",
					filter: "drop-shadow(0 0 0 transparent)",
				},
			],
			{ duration: 190, easing: "ease-out" },
		);

		skillTapAnimations.set(svg, animation);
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

		animateSkillTap(button);
		renderSkillModal(skill);
	}

	skillsSidePanel.addEventListener("click", onCategoryClick);
	skillsContainer.addEventListener("click", onSkillClick);
	skillsContainer.addEventListener("pointerdown", onSwipeStart);
	window.addEventListener("pointermove", onSwipeMove);
	window.addEventListener("pointerup", onSwipeEnd);
	window.addEventListener("pointercancel", onSwipeEnd);

	initialiseDialog(skillModal);

	renderSkillCategory(activeCategory);
	updateSwipeIndicator();

	// Keep the bubble aligned through layout changes that don't involve a click
	// (breakpoint switches, rotation) and late-loading webfonts.
	new ResizeObserver(updateBubble).observe(skillsSidePanel);
	document.fonts?.ready.then(updateBubble);
}
