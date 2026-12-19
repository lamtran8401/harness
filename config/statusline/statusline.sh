#!/bin/bash
# Claude Code status line: model · effort │ ctx % │ 5h limit │ 7d limit
# Rate limits show used % and time left until reset.
# The % color reflects pace: real usage vs. the elapsed share of the window.
# STYLE=minimal (default) or STYLE=pills. Width adapts to $COLUMNS.

# Byte-oriented locale: bash 3.2 mangles multibyte text in UTF-8 locales.
export LC_ALL=C
input=$(cat)
command -v jq >/dev/null 2>&1 || exit 0

# One jq call, unit-separator delimited (tabs would collapse empty fields), empty string for missing fields.
IFS=$'\x1f' read -r model effort ctx five five_reset week week_reset <<EOF
$(echo "$input" | jq -r '[
  (.model.display_name // ""),
  (.effort.level // ""),
  (.context_window.used_percentage // "" | tostring),
  (.rate_limits.five_hour.used_percentage // "" | tostring),
  (.rate_limits.five_hour.resets_at // "" | tostring),
  (.rate_limits.seven_day.used_percentage // "" | tostring),
  (.rate_limits.seven_day.resets_at // "" | tostring)
] | join("\u001f")' 2>/dev/null)
EOF

style=${STYLE:-minimal}  # or: pills
cols=${COLUMNS:-120}
now=${NOW:-$(date +%s)}

R=$'\033[0m'; B=$'\033[1m'
FG_CLAUDE=$'\033[38;2;217;119;87m'   # Claude brand orange #D97757
FG_MAG=$'\033[38;5;183m'; FG_GRAY=$'\033[38;5;244m'; FG_DARK=$'\033[38;5;238m'
FG_GREEN=$'\033[38;5;114m'; FG_AMBER=$'\033[38;5;221m'; FG_RED=$'\033[38;5;203m'

# Nerd Font glyphs as raw UTF-8 bytes (macOS bash 3.2 has no \u escapes).
# Icon set: "nerd" needs a Nerd Font in the terminal; "plain" uses only
# characters every monospace font has. Override with STATUSLINE_ICONS.
icons=${STATUSLINE_ICONS:-nerd}
if [ "$icons" = nerd ]; then
  I_MODEL=$'\xef\x8b\x9b '; I_EFFORT=$'\xef\x83\xa7 '; I_CTX=$'\xef\x87\x80 '
  I_5H=$'\xef\x80\x97 '; I_7D=$'\xef\x81\xb3 '; I_RESET=$'\xef\x80\xa1 '
  CAP_L=$'\xee\x82\xb6'; CAP_R=$'\xee\x82\xb4'
else
  I_MODEL=""; I_EFFORT=""; I_CTX=""; I_5H=""; I_7D=""; I_RESET=""
  CAP_L=""; CAP_R=""
fi
BG_PILL=$'\033[48;5;236m'; FG_PILL=$'\033[38;5;236m'

int() { printf '%.0f' "${1:-0}" 2>/dev/null || echo 0; }

# Color for context %: plain thresholds.
ctx_color() { local p; p=$(int "$1")
  if [ "$p" -ge 80 ]; then printf '%s' "$FG_RED"
  elif [ "$p" -ge 50 ]; then printf '%s' "$FG_AMBER"
  else printf '%s' "$FG_GREEN"; fi; }

# Color for a rate limit: compare real usage with expected pace.
pace_color() { local used expected; used=$(int "$1"); expected=$(int "$2")
  if [ "$used" -ge 90 ] || [ $((used - expected)) -gt 15 ]; then printf '%s' "$FG_RED"
  elif [ "$used" -gt "$expected" ]; then printf '%s' "$FG_AMBER"
  else printf '%s' "$FG_GREEN"; fi; }

# Expected usage % right now = elapsed share of the window.
expected_pct() { local reset=$1 window=$2 left
  [ -z "$reset" ] && { echo 0; return; }
  left=$((reset - now)); [ "$left" -lt 0 ] && left=0
  [ "$left" -gt "$window" ] && left=$window
  echo $(( (window - left) * 100 / window )); }

fmt_left() { local s=$(( $1 - now )); [ "$s" -lt 0 ] && s=0
  if [ "$s" -ge 86400 ]; then printf '%dd%dh' $((s/86400)) $((s%86400/3600))
  elif [ "$s" -ge 3600 ]; then printf '%dh%02dm' $((s/3600)) $((s%3600/60))
  else printf '%dm' $((s/60)); fi; }

# limit_seg <icon> <label> <used> <reset> <window> <detail>
# detail: 1 = countdown until reset, 0 = % only
limit_seg() { local s
  s="$FG_GRAY$1$2$R $(pace_color "$3" "$(expected_pct "$4" "$5")")$B$(int "$3")%$R"
  if [ -n "$4" ] && [ "$6" -ge 1 ]; then
    s+=" $FG_GRAY$I_RESET$(fmt_left "$4")$R"
  fi
  printf '%s' "$s"; }

visible_len() { local n; n=$(printf '%s' "$1" | perl -CS -ne 's/\e\[[0-9;]*m//g; print length'); echo "${n:-0}"; }

render() { # render <detail> <short>
  local detail=$1 short=$2 parts=() m e head=""
  m=$model; e=$effort
  [ "$short" = 1 ] && { m=${m%% *}; case $e in medium) e=med;; xhigh) e=xhi;; esac; }
  [ -n "$m" ] && head="$FG_CLAUDE$B$I_MODEL$m$R"
  [ -n "$e" ] && head+="${head:+ $FG_GRAY·$R }$FG_MAG$I_EFFORT$e$R"
  [ -n "$head" ] && parts+=("$head")
  [ -n "$ctx" ] && parts+=("$FG_GRAY${I_CTX}ctx$R $(ctx_color "$ctx")$B$(int "$ctx")%$R")
  [ -n "$five" ] && parts+=("$(limit_seg "$I_5H" 5h "$five" "$five_reset" 18000 "$detail")")
  [ -n "$week" ] && parts+=("$(limit_seg "$I_7D" 7d "$week" "$week_reset" 604800 "$detail")")
  [ "${#parts[@]}" -eq 0 ] && return
  if [ "$style" = pills ]; then
    local out="" p
    for p in "${parts[@]}"; do out+="$FG_PILL$CAP_L$R$BG_PILL ${p//$R/$R$BG_PILL} $R$FG_PILL$CAP_R$R "; done
    printf '%s' "${out% }"
  else
    local sep="  $FG_DARK│$R  " out="" p
    [ "$short" = 1 ] && sep=" $FG_DARK│$R "
    for p in "${parts[@]}"; do out+="${out:+$sep}$p"; done
    printf '%s' "$out"
  fi; }

# Responsive layout, one line always: use the richest tier that fits.
max=$(( cols - 4 ))
line=""
for tier in "1 0" "1 1" "0 1"; do   # "<detail> <short>"
  set -- $tier
  line=$(render "$1" "$2")
  [ "$(visible_len "$line")" -le "$max" ] && break
done
[ -n "$line" ] && printf '%s\n' "$line"
exit 0
