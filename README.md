# chibi-buddy

A little pixel-art Claude-chan who lives in the strip above your prompt in Claude Code.

- **Wanders** back and forth across the chat window, stepping frame by frame.
- **Thinks** while Claude is working: she stops, sways, and gets a thought bubble with blinking dots.
- **Cheers** when Claude finishes a reply: a happy jump with sparkles for a few seconds.
- **Reacts to your usage limits** (on a Claude subscription), going by whichever 5-hour or weekly window is closest to running out:

| Usage | Claude-chan |
| --- | --- |
| Under 50% | Relaxed, closed-eye smile, slow stroll |
| 50–80% | Eyes open, walking a bit faster |
| 80–95% | Worried: a tear, a frown, a sweat drop, fast pacing, plus a note saying how much is left and when it resets |
| Over 95% | Panicking: tears, open mouth, sweat flying, running and shaking |

Hover over her to see how much of your limit is left. Type `/dance` to send her for a nap, and again to wake her.

In a plain terminal she shows up as a little kaomoji face instead of the sprite.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install chibi-buddy --marketplace ATCB1/chibi-buddy
```

Answer `y` to add the marketplace, then pick a scope (user scope is first; press Enter).

From a shell:

```
claude plugin install chibi-buddy --marketplace ATCB1/chibi-buddy
```

In the Claude desktop app: click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `ATCB1/chibi-buddy`, then **Add plugin**.

## Notes

- The usage moods need a Claude subscription. Without one there are no rate-limit figures, and she stays relaxed.
- Claude-chan is a fan character, not an official Anthropic mascot. This sprite is original fan art.

## License

MIT
