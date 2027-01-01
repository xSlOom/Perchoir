import test from 'node:test';
import assert from 'node:assert/strict';

import * as MediaAddresses from '../../src/content/media/media-addresses.ts';
const { parseImage, parseVideo } = MediaAddresses;

test('requests the original image size first', () => {
    const image = parseImage('https://pbs.twimg.com/media/Ab_-1?format=webp&name=small');
    assert.equal(image?.urls?.[0], 'https://pbs.twimg.com/media/Ab_-1?format=jpg&name=orig');
    assert.equal(parseImage('https://pbs.twimg.com/media/Ab.png:large')?.extension, 'png');
});

test('ignores images that do not come from a post', () => {
    assert.equal(parseImage('https://pbs.twimg.com/profile_images/1/a.jpg'), null);
    assert.equal(parseImage('https://example.com/media/a'), null);
});

test('recognizes GIFs and videos from their thumbnail', () => {
    const gif = parseVideo('https://pbs.twimg.com/tweet_video_thumb/Gx.jpg');
    const video = parseVideo('https://pbs.twimg.com/ext_tw_video_thumb/123/pu/img/a.jpg');
    assert.deepEqual(gif?.urls, ['https://video.twimg.com/tweet_video/Gx.mp4']);
    assert.equal(video?.videoId, '123');
});
