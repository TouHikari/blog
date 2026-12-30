<script setup lang="ts">
import SearchArt from './search/SearchArt.vue'
import SearchFeedback from './search/SearchFeedback.vue'
import SearchHighlight from './search/SearchHighlight.vue'
import SearchPreview from './search/SearchPreview.vue'
import { toIsoDate } from '~/utils/date'
import { useSearchDialog } from '~/composables/useSearchDialog'
import { useSearchLocation } from '~/composables/useSearchLocation'

const emit = defineEmits<{ open: [] }>()
const {
  dialog, trigger, input, list, pane, opened, composing, query, term, expanded, results, current, index, partial,
  feedback, summary, suggestions, preview, open, close, retry, change, togglePreview, hover, activate, onKey
} = useSearchDialog(() => emit('open'))
const missing = useSearchLocation()
const id = useId()
const backdrop = ref(false)
</script>

<template>
  <button
    ref="trigger" type="button" class="site-search-trigger" aria-label="搜索文章" title="搜索文章"
    aria-haspopup="dialog" :aria-controls="id" :aria-expanded="opened" aria-keyshortcuts="Control+k Meta+k" @click="open()">
    <svg width="20" height="20" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
      <circle cx="10" cy="10" r="7" /><path d="m15 15 6 6" />
    </svg>
    <span>搜索</span><kbd>Ctrl K</kbd>
  </button>
  <dialog
    :id="id" ref="dialog" class="site-search" aria-label="站内搜索" @cancel.prevent="!composing && close()"
    @pointerdown="backdrop = $event.target === dialog" @click="backdrop && $event.target === dialog ? close() : activate($event)">
    <div v-if="opened" class="search-inner">
      <div class="banner">
        <div class="heading"><strong>站内搜索</strong><small>[ FIND ]</small><SearchArt /></div>
        <div class="field">
          <svg width="24" height="24" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">
            <circle cx="10" cy="10" r="7" /><path d="m15 15 7 7" />
          </svg>
          <input
            ref="input" v-model="query" type="text" role="combobox" aria-label="搜索文章" aria-expanded="true"
            :aria-controls="id + '-list'" :aria-activedescendant="current ? id + '-option-' + index : undefined"
            placeholder="搜索标题、标签或正文…" autocomplete="off" enterkeyhint="search" spellcheck="false" autofocus
            @compositionstart="composing = true" @compositionend="composing = false"
            @input="!composing && change(($event.target as HTMLInputElement).value)" @keydown="onKey">
          <button v-if="query" type="button" class="clear" @click="change('')">清空</button>
          <button type="button" class="exit" aria-label="关闭搜索" @click="close()"><kbd>Esc</kbd><span>×</span></button>
        </div>
      </div>
      <div class="info">
        <div role="status" aria-atomic="true">{{ summary }}<span class="announce"> {{ feedback?.text }}</span></div>
        <div v-if="!term" class="suggestions">
          <button v-for="tag in suggestions" :key="tag.name" type="button" @click="change('#' + tag.name)">#{{ tag.name }}</button>
        </div>
      </div>
      <SearchFeedback v-if="feedback" v-bind="feedback" :class="{ empty: !results.length }" @action="retry" />
      <div v-show="results.length" class="results">
        <div :id="id + '-list'" ref="list" role="listbox" aria-label="文章列表">
          <div
            v-for="(result, i) in results" :id="id + '-option-' + i" :key="result.article.path"
            role="option" :aria-selected="index === i" @pointermove="hover($event, result.article.path)">
            <time :datetime="toIsoDate(result.article.date)">{{ toIsoDate(result.article.date) }}</time>
            <a :href="result.article.path" tabindex="-1">
              <SearchHighlight :text="result.article.title" :query="term" />
            </a>
            <button
              class="toggle" type="button" :aria-expanded="expanded === result.article.path"
              :aria-label="'预览 ' + result.article.title" @click="togglePreview(result.article.path)">
              预览 {{ expanded === result.article.path ? '−' : '+' }}
            </button>
            <SearchPreview
              v-if="expanded === result.article.path" class="inline" inline :partial="partial" :result="result"
              :query="term" :excerpt="preview(result.article.path)" />
          </div>
        </div>
        <div ref="pane" class="preview" role="region" aria-label="正文预览" tabindex="0">
          <SearchPreview v-if="current" :partial="partial" :result="current" :query="term" :excerpt="preview(current.article.path)" />
        </div>
      </div>
      <div class="help">
        <kbd>↑</kbd><kbd>↓</kbd> 选择 <kbd>Enter ↵</kbd> 打开文章
        <small v-if="current">{{ String(index + 1).padStart(2, '0') }} / {{ String(results.length).padStart(2, '0') }}</small>
      </div>
    </div>
  </dialog>
  <div v-if="missing" class="search-notice" role="status">未能定位这段文字，已打开全文。</div>
</template>

<style scoped lang="scss">
.site-search-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-width: 44px;
  height: 35px;
  padding: 0 10px;
  border: 1px solid var(--rule);
  border-radius: 20px;
  color: var(--paper);
  background: var(--panel);
  transition: box-shadow .25s, border-color .2s;
  cursor: pointer;
  font: 14px var(--sans);
  white-space: nowrap;
  &:is(:hover, :focus-visible) {
    border-color: var(--mint);
    box-shadow: 0 0 12px color-mix(in srgb, var(--mint) 7%, transparent);
  }
  kbd { font: 11px var(--mono); border: 1px solid var(--rule); padding: 1px 4px; border-radius: 4px; }
  @media (max-width: 960px) {
    width: 44px;
    height: 44px;
    border: 0;
    background: none;
    border-radius: 50%;
    span, kbd { display: none; }
  }
}
.search-notice {
  position: fixed;
  z-index: 2000;
  top: calc(var(--header-height) + 16px);
  left: 50%;
  transform: translateX(-50%);
  background: var(--panel);
  color: var(--mint);
  border: 1px solid;
  padding: 10px 16px;
  max-width: 90vw;
  width: max-content;
  font: 14px/1.5 var(--sans);
}
:global(html:has(dialog.site-search[open])) { overflow: hidden; }
:global(::highlight(article-match)) { background-color: var(--mint); color: var(--screen); }
:global([data-article-body] .article-match) { outline: 2px solid var(--mint); outline-offset: 4px; }
:global(html.no-art .site-search .search-art) { display: none; }
.site-search {
  --view-height: 100dvh;
  --pad: 30px;
  --edge: color-mix(in srgb, var(--ink) 18%, transparent);
  position: fixed;
  inset: var(--view-top, 0px) 0 auto;
  margin: calc(var(--view-height) * .09) auto 0;
  padding: 0;
  width: min(1080px, 94vw);
  max-width: 100vw;
  height: min(665px, calc(var(--view-height) * .8));
  max-height: var(--view-height);
  background: var(--panel);
  color: var(--paper);
  border: 1px solid var(--edge);
  border-radius: 6px;
  box-shadow: 0 35px 100px #0009;
  overflow: hidden;
  font: 14px/1.6 var(--sans);
  text-align: left;
  user-select: text;
  color-scheme: dark;
  &::backdrop { background: color-mix(in srgb, var(--screen) 72%, transparent); backdrop-filter: blur(7px); }
  .search-inner { display: flex; flex-direction: column; height: 100%; }
  .announce { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  button, :deep(a) { font: inherit; background: none; border: none; color: inherit; cursor: pointer; text-decoration: none; padding: 0; }
  button:hover { color: var(--mint); }
  :deep(:is(button,a,.preview):focus-visible) { outline: 2px solid var(--hot); outline-offset: -2px; }
  kbd { display: inline-block; font: 12px/21px var(--mono); padding: 0 6px; border-radius: 4px; border: 1px solid var(--edge); }
  small, time, .suggestions { font: 12px/1.6 var(--mono); color: var(--hot); }
  :deep(mark) { background: var(--mint); color: var(--screen); padding: 0 .05em; }
  :deep(.context mark) { background: none; color: var(--mint); font-weight: 650; }
  .banner { display: grid; align-items: center; grid-template-columns: 42% 1fr; padding: 8px var(--pad); border-bottom: 1px solid var(--edge); }
  .banner:focus-within { border-color: color-mix(in srgb, var(--mint) 53%, transparent); }
  .heading, .field, .info, .help, .suggestions { display: flex; align-items: center; gap: 12px; }
  .heading {
    min-height: 84px;
    strong { font: 850 clamp(25px, 2.6vw, 35px)/1.2 var(--news); white-space: nowrap; }
    small { color: var(--mint); white-space: nowrap; }
    .search-art { width: min(42%, 172px); margin: 0 5% 0 auto; }
  }
  .field {
    min-width: 0;
    padding-left: 30px;
    border-left: 1px solid var(--edge);
    svg { flex: none; color: var(--mint); }
    button { min-height: 44px; min-width: 36px; font-size: 12px; }
    .clear { color: var(--hot); }
    .exit span { display: none; }
  }
  input {
    min-width: 0;
    flex: 1;
    border: 0;
    padding: 0;
    color: var(--paper);
    caret-color: var(--mint);
    background: none;
    font: 500 21px/1.55 var(--sans);
    outline: none;
    box-shadow: none;
    &::placeholder { color: var(--muted); }
  }
  .info, .help { flex: none; padding: 0 var(--pad); height: 50px; font: 12px var(--sans); color: var(--muted); }
  .info { justify-content: space-between; white-space: nowrap; }
  .suggestions { overflow: hidden; button { min-height: 36px; text-overflow: ellipsis; overflow: hidden; } }
  .help { gap: 7px; border-top: 1px solid var(--edge); small { margin-left: auto; } }
  .results { display: flex; flex: 1; min-height: 0; overflow: hidden; }
  [role=listbox], .preview { overflow: auto; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: var(--edge) transparent; min-width: 0; flex: 1; }
  [role=listbox] { padding: 0 15px 12px; }
  .preview { flex: 1.24; padding: 8px 32px 26px; border-left: 1px solid var(--edge); }
  [role=option] {
    position: relative;
    padding: 15px 32px 15px 15px;
    overflow-wrap: anywhere;
    border-radius: 3px;
    time { display: block; margin: 0 0 5px; color: var(--muted); }
    > a { font: 750 18px/1.55 var(--news); color: var(--paper); }
    > a:hover { text-decoration: underline; text-underline-offset: 4px; color: var(--mint); }
    &[aria-selected=true] {
      background: color-mix(in srgb, var(--mint) 8%, transparent);
      &::before, &::after { content: ''; position: absolute; color: var(--mint); }
      &::before { width: 2px; inset: 0 auto 0 0; background: currentColor; box-shadow: 0 0 9px; }
      &::after { content: '→'; right: 14px; top: 50%; transform: translateY(-50%); font-size: 18px; }
    }
  }
  .inline, .toggle { display: none; }
  @media (max-width: 800px) {
    .banner { display: block; padding: 0 var(--pad); }
    .heading { min-height: 80px; }
    .heading .search-art { margin: 0 0 0 auto; }
    .field { padding: 0; border: 0; height: 58px; }
    .preview { display: none; }
    .inline { display: block; }
    .toggle { display: block; color: var(--mint); font-size: 13px; min-height: 40px; }
    [role=option][aria-selected=true]::after { top: 12px; transform: none; }
  }
  @media (max-width: 620px) {
    --pad: 16px;
    width: 100vw;
    margin: 0;
    height: var(--view-height);
    border: 0;
    border-radius: 0;
    .heading { gap: 8px; strong { font-size: clamp(22px, 7vw, 29px); } }
    .field { gap: 8px; }
    input { font-size: 16px; }
    .exit kbd, .help, .suggestions button:last-child:nth-child(3) { display: none; }
    .field .exit span { display: block; font: 24px/34px var(--mono); }
    .info { gap: 6px; height: 43px; }
    [role=listbox] { padding: 0 6px calc(12px + env(safe-area-inset-bottom)); }
    [role=option] { padding: 14px 30px 14px 10px; > a { font-size: 17px; } }
  }
  &.compact {
    margin-top: 0;
    height: var(--view-height);
    .banner { display: block; }
    .heading, .help { display: none; }
    .field { padding: 0; border: 0; height: 48px; }
    .info { height: 36px; }
  }
}
</style>
