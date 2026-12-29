# Streamlabs emote effects

Adds FrankerFaceZ and BetterTTV emote modifiers, and stacked zero-width emotes, to the Streamlabs Chat Box for Twitch. It is one JavaScript file that you paste into the widget.

## What it supports

| Type | Emotes | Where to put it |
| --- | --- | --- |
| FFZ modifiers | `ffzW` `ffzX` `ffzY` `ffzSpin` `ffzSlide` `ffzRainbow` `ffzHyper` `ffzCursed` `ffzJam` `ffzBounce` `ffzArrive` `ffzLeave` | After the emote: `Kappa ffzX` |
| BTTV modifiers | `w!` wide, `h!` `v!` flip, `l!` `r!` rotate, `z!` no space, `c!` cursed, `p!` party, `s!` shake | Before the emote: `w! Kappa` |
| Zero-width emotes | 7TV emotes the channel has set as zero-width, and BTTV's (`SantaHat`, `TopHat`, `cvMask` and others) | After the emote to stack on |

An FFZ modifier after a stack applies to the whole stack. A modifier right after the base emote applies only to that emote.

It also repairs messages containing `<` and `>` if Streamlabs shows them as `&lt;` and `&gt;`.

## Install

1. In the Streamlabs dashboard, open **All Widgets > Chat Box**.
2. Turn on BTTV, FFZ and 7TV emotes in the Chat Box settings.
3. Set **Enable Custom HTML/CSS** to **Enabled**. Leave the HTML and CSS tabs as they are.
4. Open the **JS** tab and paste all of [`emote-effects.js`](emote-effects.js) at the very end.
5. Save, then refresh the browser source in OBS or Streamlabs Desktop.

To update, replace the old pasted code with the new file.

## Settings

Change these in the `SETTINGS` block near the top of the script.

| Setting | Default | What it does |
| --- | --- | --- |
| `ffzModifiers` | `true` | FFZ modifiers |
| `bttvModifiers` | `true` | BTTV modifiers |
| `zeroWidth` | `true` | Stacks zero-width emotes |
| `fixEscapedMessages` | `true` | Repairs `&lt;` / `&gt;` messages |
| `debug` | `false` | Logs each message's HTML to the browser console |

## How it works

When the widget loads, the script gets the emote lists from the FFZ, BTTV and 7TV APIs, plus the channel's own lists when the first message arrives. Refresh the browser source after changing the channel's emotes.

## Reporting a problem

Include the exact chat message, and the `[emote-effects]` "before" and "after" console lines with `debug` set to `true`.

## License

[MIT](LICENSE). The color filter values for `ffzHyper` and `ffzCursed` come from [FrankerFaceZ](https://github.com/FrankerFaceZ/FrankerFaceZ), copyright 2016 Dan Salvato LLC, under the [Apache License 2.0](licenses/FrankerFaceZ-Apache-2.0.txt).

This project isn't affiliated with Streamlabs, Twitch, FrankerFaceZ, BetterTTV or 7TV.
