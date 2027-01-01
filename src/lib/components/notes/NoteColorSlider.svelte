<script lang="ts">
	import { DEFAULT_NOTE_HUE, normalizeNoteHue, noteColorOklchCss } from '$lib/utils/note-color';

	let {
		liveColor = null as number | null,
		disabled = false,
		onColorChange
	}: {
		liveColor?: number | null;
		disabled?: boolean;
		onColorChange: (hue: number | null) => void;
	} = $props();

	let hue = $derived(normalizeNoteHue(liveColor) ?? DEFAULT_NOTE_HUE);
	let swatchCss = $derived(liveColor == null ? 'transparent' : noteColorOklchCss(hue));
	let canClear = $derived(normalizeNoteHue(liveColor) != null);

	function onHueInput(event: Event) {
		const value = Number((event.currentTarget as HTMLInputElement).value);
		if (!Number.isFinite(value)) return;
		onColorChange(Math.min(359, Math.max(0, Math.round(value))));
	}

	function onClear() {
		if (!canClear || disabled) return;
		onColorChange(null);
	}
</script>

<section
	class="note-detail__block note-detail__block--editing note-color-slider"
	aria-labelledby="note-color-label"
>
	<h2 id="note-color-label" class="note-detail__block-title">Color</h2>
	<div class="cluster cluster--roomy">
		<span class="note-color-slider__swatch" style:--swatch={swatchCss} aria-hidden="true"></span>
		<input
			type="range"
			class="note-color-slider__input"
			min="0"
			max="359"
			step="1"
			value={hue}
			{disabled}
			aria-label="Note color hue"
			oninput={onHueInput}
		/>
		<button
			type="button"
			class="btn btn-secondary btn--compact note-color-slider__clear"
			disabled={disabled || !canClear}
			onclick={onClear}
		>
			Clear
		</button>
	</div>
</section>
