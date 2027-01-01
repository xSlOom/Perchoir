interface PostOptions {
    handle: string;
    text: string;
    name?: string;
    label?: string;
    media?: string;
    context?: string;
    badge?: string;
}

export interface Design {
    name: string;
    handles: [string, string];
    postId: string;
    sidebar: string;
    timeline: string;
    actions: string;
    html: string;
    profileHtml: string;
    typesHtml: string;
}

const PAGE_SCRIPT = `
  document.cookie = 'ct0=csrf123;path=/';
  window.shortcuts = [];
  window.openedPosts = 0;
  window.callApi = (operation, screenName) => {
    const variables = encodeURIComponent(JSON.stringify(screenName ? { screenName } : {}));
    return fetch(API_URL + operation + '?variables=' + variables, {
      headers: { authorization: 'Bearer test', 'x-twitter-active-user': 'yes' }
    });
  };
  document.addEventListener('keydown', event => shortcuts.push(event.key));
  document.addEventListener('click', event => {
    if (event.target.closest('article')) openedPosts++;
  });
  callApi('HomeTimeline');`;

const pageScript = (apiUrl: string) =>
    `<script>const API_URL = '${apiUrl}';${PAGE_SCRIPT}</script>`;

const MEDIA = `
  <div role="group">
    <button data-testid="reply" data-engagement-action="reply">
      <svg width="9" height="9"></svg><span class="counter">12</span>
    </button>
  </div>
  <a data-engagement-action="media"><div class="media-content">image</div></a>
  <div class="photos" style="position:relative;width:260px">
    <img class="photo" style="width:120px;height:90px"
      src="https://pbs.twimg.com/media/AAA?format=jpg&name=small"><img
      style="width:120px;height:90px" src="https://pbs.twimg.com/media/BBB?format=png&name=small">
    <div style="position:absolute;inset:0"></div>
  </div>
  <div style="width:200px"><video style="display:block;width:200px;height:100px"
    poster="https://pbs.twimg.com/ext_tw_video_thumb/777/pu/img/a.jpg"></video></div>`;

const MENU = `<style>nav a { display: block }</style>
  <a href="/home">Home</a><a href="/explore">Explore</a>
  <a href="/i/chat">Messages</a><a href="/jobs">Jobs</a>
  <a href="/i/grok">Grok</a><a href="/i/premium_sign_up">Premium</a>`;
const COUNTERS = `
  <a class="following" href="/zoe/following">12 following</a>
  <a class="followers" href="/zoe/verified_followers">34 followers</a>`;
const PHOTO = `<div><img style="width:120px;height:90px"
  src="https://pbs.twimg.com/media/CCC?format=jpg&name=small"></div>`;
const LEGACY_PROFILE = `
  <a class="banner" href="/zoe/header_photo" style="display:block;height:200px">Banner</a>
  <div data-testid="UserName"><div><span>Zoé</span></div><div><span>@zoe</span></div></div>
  ${COUNTERS}`;
const MODERN_PROFILE = `
  <div class="banner" style="height:200px"><img
    src="https://pbs.twimg.com/profile_banners/1/2/1500x500"></div>
  <div><h1>Zoé</h1><div><span>@zoe</span></div></div>
  ${COUNTERS}`;

const AVATAR_STYLE = 'display:block;width:40px;height:40px;border-radius:50%';

function legacyPost({
    handle,
    name = handle,
    text,
    label = '',
    media = '',
    context = '',
    badge = ''
}: PostOptions): string {
    return `
    <div data-testid="cellInnerDiv"><div>
      <article data-testid="tweet" class="separator">
        <div data-testid="Tweet-User-Avatar"><div data-testid="UserAvatar-Container-${handle}">
          <div class="avatar" style="${AVATAR_STYLE}"></div>
        </div></div>
        ${context}
        <div data-testid="User-Name" style="display:flex">
          <div><a href="/${handle}"><span>${name}</span>${badge}</a></div>
          <div><a href="/${handle}"><span>@${handle}</span></a>
            <a href="/${handle}/status/42">2h</a></div>
        </div>
        ${label && `<div><span>${label}</span></div>`}
        <div data-testid="tweetText"><span>${text}</span></div>
        ${media}
      </article>
    </div></div>`;
}

const legacyPage = (
    profileHeader = '',
    morePosts = ''
): string => `<!doctype html><html><head><style>
      .background { background-color: rgba(0, 0, 0, 1) }
      .separator { border-bottom: 1px solid rgb(47, 51, 54); padding: 12px }
      .link { color: rgb(29, 155, 240) }
    </style></head>
    <body style="background-color: rgb(0, 0, 0);color:#fff;font-family:sans-serif">
    ${pageScript('/i/api/graphql/abcdefghijkl/')}
    <div style="display:flex">
      <header><nav>
        ${MENU}
      </nav></header>
      <main><div style="width:990px"><div style="display:flex;justify-content:space-between">
        <div data-testid="primaryColumn" class="background" style="width:600px;max-width:600px">
          ${profileHeader}
          <div role="tablist">
            <div role="tab" aria-selected="true">Pour vous</div>
            <div role="tab" aria-selected="false" onclick="window.isFollowingOpen=true">Abonnements</div>
          </div>
          ${legacyPost({
              handle: 'alice',
              name: '@fake_account',
              text: '<b style="color: rgb(231, 233, 234)">Hello</b> <a class="link">#link</a>',
              media: MEDIA
          })}
          ${legacyPost({ handle: 'bob', text: 'Talking about crypto here' })}
          ${legacyPost({ handle: 'brand', text: 'Buy now', label: 'Sponsorisé' })}
          ${legacyPost({ handle: 'carol', text: 'Ad' })}
          ${morePosts}
        </div>
        <div data-testid="sidebarColumn" style="width:350px">
          <div><input></div>
          <div id="trends"><section><h2>Tendances</h2><p>#topic</p></section></div>
          <div id="suggestions"><aside><h2>Vous pourriez aimer</h2><p>x</p></aside></div>
        </div>
      </div></div></main>
    </div></body></html>`;

const LEGACY_TYPES = [
    legacyPost({
        handle: 'reposted',
        text: 'Reposted text',
        context:
            '<a href="/friend"><span data-testid="socialContext">Friend a reposté</span></a>'
    }),
    legacyPost({
        handle: 'pinned',
        text: 'Pinned text',
        context: '<div><span data-testid="socialContext">Épinglé</span></div>'
    }),
    legacyPost({
        handle: 'quoter',
        text: 'I am quoting',
        media: '<div role="link"><div data-testid="User-Name"><span>@source</span></div></div>'
    }),
    legacyPost({ handle: 'silent', text: '', media: PHOTO }),
    legacyPost({
        handle: 'verified',
        text: 'Reply',
        badge: '<svg data-testid="icon-verified" width="9" height="9"></svg>'
    })
].join('');

export const LEGACY: Design = {
    name: 'old design',
    handles: ['alice', 'bob'],
    postId: '42',
    sidebar: '[data-testid="sidebarColumn"]',
    timeline: '[data-testid="primaryColumn"]',
    actions: '[role="group"]',
    html: legacyPage(),
    profileHtml: legacyPage(LEGACY_PROFILE),
    typesHtml: legacyPage('', LEGACY_TYPES)
};

function modernPost({
    handle,
    text,
    label = '',
    media = '',
    context = '',
    badge = ''
}: PostOptions): string {
    return `
    <li><div role="link" data-href="/${handle}/status/1"><article class="group/post">
      <div data-post-avatar="true"><a class="avatar" style="${AVATAR_STYLE}"></a></div>
      ${context}
      <div class="x-middot-group" style="display:flex">
        <a href="/${handle}"><div>${handle}</div>${badge}</a><span>@${handle}</span><span>2h</span>
        ${label && `<span>${label}</span>`}
      </div>
      <div dir="auto" class="whitespace-pre-wrap">${text}</div>
      ${media}
    </article></div></li>`;
}

const VIDEO_PATH = 'https:\\/\\/video.twimg.com\\/ext_tw_video\\/777\\/pu\\/vid\\/avc1';

const modernPage = (
    profileHeader = '',
    morePosts = ''
): string => `<!doctype html><html data-app-version="1" data-theme="dark"><head><style>
      :root[data-theme=dark] {
        --x-bg-primary: #000; --x-fg-primary: #fff; --x-border-normal: #333;
      }
      .bg-primary { background: var(--x-bg-primary) }
      body { color: var(--x-fg-primary); font-family: sans-serif }
      [class*="600px"] { --x-main-column-width: 600px }
      .timeline { width: var(--x-main-column-width) }
      li { border-bottom: 1px solid var(--x-border-normal) }
    </style></head>
    <body class="bg-primary">
    ${pageScript('https://api.x.com/graphql/abcdefghijkl/')}
    <script type="application/json">{
      "low": "${VIDEO_PATH}\\/320x180\\/low.mp4?tag=12",
      "high": "${VIDEO_PATH}\\/1280x720\\/high.mp4?tag=12"
    }</script>
    <div class="[--x-main-column-width:600px]" style="display:flex">
      <nav>${MENU}</nav>
      <div class="timeline">${profileHeader || '<h1>X</h1>'}<div id="urt:home"><ul>
        ${modernPost({ handle: 'dave', text: 'Hi', media: MEDIA })}
        ${modernPost({ handle: 'erin', text: 'crypto again' })}
        ${modernPost({ handle: 'brand', text: 'Buy now', label: 'Ad' })}
        ${morePosts}
      </ul></div></div>
      <div id="sidebar" style="width:350px;min-height:400px">
        <div><input></div>
        <div id="trends"><h2>What’s happening</h2><p>a</p></div>
        <div id="suggestions"><h2>Who to follow</h2><p>b</p></div>
      </div>
    </div></body></html>`;

const MODERN_TYPES = [
    modernPost({
        handle: 'reposted',
        text: 'Reposted text',
        context:
            '<a href="/friend"><svg data-icon="icon-repost-fill"></svg><span>Friend reposted</span></a>'
    }),
    modernPost({
        handle: 'pinned',
        text: 'Pinned text',
        context: '<div><span>Pinned</span></div>'
    }),
    modernPost({
        handle: 'quoter',
        text: 'I am quoting',
        media: '<div role="link" data-href="/source/status/9"><span>@source</span></div>'
    }),
    modernPost({ handle: 'silent', text: '', media: PHOTO }),
    modernPost({
        handle: 'verified',
        text: 'Reply',
        badge: '<svg aria-label="Verified account" width="9" height="9"></svg>'
    })
].join('');

export const MODERN: Design = {
    name: 'new design',
    handles: ['dave', 'erin'],
    postId: '1',
    sidebar: '#sidebar',
    timeline: '.timeline',
    actions: '[data-engagement-action="reply"]',
    html: modernPage(),
    profileHtml: modernPage(MODERN_PROFILE),
    typesHtml: modernPage('', MODERN_TYPES)
};

export const DESIGNS = [LEGACY, MODERN];
