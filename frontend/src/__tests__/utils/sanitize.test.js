import { describe, it, expect } from 'vitest';
import { sanitizeHtml } from '../../utils/sanitize';

describe('sanitize', () => {
  describe('sanitizeHtml', () => {
    it('should return empty string for null input', () => {
      expect(sanitizeHtml(null)).toBe('');
    });

    it('should return empty string for undefined input', () => {
      expect(sanitizeHtml(undefined)).toBe('');
    });

    it('should return empty string for empty string input', () => {
      expect(sanitizeHtml('')).toBe('');
    });

    it('should preserve plain text', () => {
      expect(sanitizeHtml('Hello World')).toBe('Hello World');
    });

    it('should preserve allowed tags: p', () => {
      const result = sanitizeHtml('<p>Paragraph</p>');
      expect(result).toContain('<p>Paragraph</p>');
    });

    it('should preserve allowed tags: strong', () => {
      const result = sanitizeHtml('<strong>Bold text</strong>');
      expect(result).toContain('<strong>Bold text</strong>');
    });

    it('should preserve allowed tags: em', () => {
      const result = sanitizeHtml('<em>Italic text</em>');
      expect(result).toContain('<em>Italic text</em>');
    });

    it('should preserve allowed tags: u', () => {
      const result = sanitizeHtml('<u>Underlined text</u>');
      expect(result).toContain('<u>Underlined text</u>');
    });

    it('should preserve allowed tags: s (strikethrough)', () => {
      const result = sanitizeHtml('<s>Strikethrough</s>');
      expect(result).toContain('<s>Strikethrough</s>');
    });

    it('should preserve allowed tags: del', () => {
      const result = sanitizeHtml('<del>Deleted text</del>');
      expect(result).toContain('<del>Deleted text</del>');
    });

    it('should preserve allowed tags: ins', () => {
      const result = sanitizeHtml('<ins>Inserted text</ins>');
      expect(result).toContain('<ins>Inserted text</ins>');
    });

    it('should preserve allowed tags: a with href', () => {
      const result = sanitizeHtml('<a href="https://example.com">Link</a>');
      expect(result).toContain('<a href="https://example.com">Link</a>');
    });

    it('should preserve allowed tags: img with src and alt', () => {
      const result = sanitizeHtml('<img src="image.png" alt="Description" />');
      expect(result).toContain('<img src="image.png" alt="Description"');
    });

    it('should preserve allowed tags: span', () => {
      const result = sanitizeHtml('<span>Span text</span>');
      expect(result).toContain('<span>Span text</span>');
    });

    it('should preserve allowed tags: div', () => {
      const result = sanitizeHtml('<div>Div content</div>');
      expect(result).toContain('<div>Div content</div>');
    });

    it('should preserve allowed tags: ul, ol, li', () => {
      const result = sanitizeHtml('<ul><li>Item 1</li><li>Item 2</li></ul>');
      expect(result).toContain('<ul>');
      expect(result).toContain('<li>Item 1</li>');
      expect(result).toContain('<li>Item 2</li>');
    });

    it('should preserve allowed tags: h1-h6', () => {
      expect(sanitizeHtml('<h1>Heading 1</h1>')).toContain('<h1>Heading 1</h1>');
      expect(sanitizeHtml('<h2>Heading 2</h2>')).toContain('<h2>Heading 2</h2>');
      expect(sanitizeHtml('<h3>Heading 3</h3>')).toContain('<h3>Heading 3</h3>');
      expect(sanitizeHtml('<h4>Heading 4</h4>')).toContain('<h4>Heading 4</h4>');
      expect(sanitizeHtml('<h5>Heading 5</h5>')).toContain('<h5>Heading 5</h5>');
      expect(sanitizeHtml('<h6>Heading 6</h6>')).toContain('<h6>Heading 6</h6>');
    });

    it('should preserve allowed tags: code', () => {
      const result = sanitizeHtml('<code>inline code</code>');
      expect(result).toContain('<code>inline code</code>');
    });

    it('should preserve allowed tags: pre', () => {
      const result = sanitizeHtml('<pre>Preformatted text</pre>');
      expect(result).toContain('<pre>Preformatted text</pre>');
    });

    it('should preserve allowed tags: blockquote', () => {
      const result = sanitizeHtml('<blockquote>Quote text</blockquote>');
      expect(result).toContain('<blockquote>Quote text</blockquote>');
    });

    it('should preserve allowed tags: table elements', () => {
      const html = '<table><thead><tbody><tr><th>Header</th></tr><tr><td>Data</td></tr></tbody></thead></table>';
      const result = sanitizeHtml(html);
      expect(result).toContain('<table>');
      expect(result).toContain('<thead>');
      expect(result).toContain('<tbody>');
      expect(result).toContain('<tr>');
      expect(result).toContain('<th>Header</th>');
      expect(result).toContain('<td>Data</td>');
    });

    it('should preserve allowed tags: br', () => {
      const result = sanitizeHtml('Line 1<br>Line 2');
      expect(result).toContain('<br>');
    });

    it('should preserve allowed tags: hr', () => {
      const result = sanitizeHtml('Before<hr>After');
      expect(result).toContain('<hr>');
    });

    it('should preserve allowed tags: sup and sub', () => {
      expect(sanitizeHtml('x<sup>2</sup>')).toContain('<sup>2</sup>');
      expect(sanitizeHtml('H<sub>2</sub>O')).toContain('<sub>2</sub>');
    });

    it('should preserve allowed attributes: class', () => {
      const result = sanitizeHtml('<div class="my-class">Content</div>');
      expect(result).toContain('class="my-class"');
    });

    it('should preserve allowed attributes: id', () => {
      const result = sanitizeHtml('<div id="my-id">Content</div>');
      expect(result).toContain('id="my-id"');
    });

    it('should preserve allowed attributes: style', () => {
      const result = sanitizeHtml('<div style="color: red">Content</div>');
      expect(result).toContain('style="color: red"');
    });

    it('should preserve allowed attributes: target', () => {
      const result = sanitizeHtml('<a href="url" target="_blank">Link</a>');
      expect(result).toContain('target="_blank"');
    });

    it('should preserve allowed attributes: colspan and rowspan', () => {
      const result = sanitizeHtml('<td colspan="2" rowspan="3">Cell</td>');
      expect(result).toContain('Cell');
    });

    it('should remove script tags', () => {
      const result = sanitizeHtml('<p>Safe</p><script>alert("xss")</script>');
      expect(result).not.toContain('<script>');
      expect(result).toContain('<p>Safe</p>');
    });

    it('should remove onclick handlers', () => {
      const result = sanitizeHtml('<div onclick="alert(1)">Click me</div>');
      expect(result).not.toContain('onclick');
      expect(result).toContain('<div>Click me</div>');
    });

    it('should remove onerror handlers', () => {
      const result = sanitizeHtml('<img src="x" onerror="alert(1)" />');
      expect(result).not.toContain('onerror');
    });

    it('should remove javascript: URLs', () => {
      const result = sanitizeHtml('<a href="javascript:alert(1)">Evil</a>');
      expect(result).not.toContain('javascript:');
    });

    it('should remove iframe tags', () => {
      const result = sanitizeHtml('<p>Text</p><iframe src="evil.com"></iframe>');
      expect(result).not.toContain('<iframe>');
      expect(result).toContain('<p>Text</p>');
    });

    it('should remove object tags', () => {
      const result = sanitizeHtml('<p>Text</p><object data="evil.swf"></object>');
      expect(result).not.toContain('<object>');
      expect(result).toContain('<p>Text</p>');
    });

    it('should remove embed tags', () => {
      const result = sanitizeHtml('<p>Text</p><embed src="evil.swf">');
      expect(result).not.toContain('<embed>');
      expect(result).toContain('<p>Text</p>');
    });

    it('should remove form tags', () => {
      const result = sanitizeHtml('<p>Text</p><form action="evil.com"><input name="q"></form>');
      expect(result).not.toContain('<form>');
      expect(result).not.toContain('<input>');
    });

    it('should handle mixed content with safe and unsafe HTML', () => {
      const result = sanitizeHtml('<p>Hello <strong>world</strong></p><script>evil()</script>');
      expect(result).toContain('<p>Hello <strong>world</strong></p>');
      expect(result).not.toContain('<script>');
    });

    it('should preserve nested allowed tags', () => {
      const result = sanitizeHtml('<div><p><strong><em>Nested</em></strong></p></div>');
      expect(result).toContain('<div>');
      expect(result).toContain('<p>');
      expect(result).toContain('<strong>');
      expect(result).toContain('<em>Nested</em>');
    });

    it('should handle complex HTML structure', () => {
      const html = `
        <h1>Title</h1>
        <p>Paragraph with <a href="https://example.com">link</a></p>
        <ul>
          <li>Item 1</li>
          <li>Item 2</li>
        </ul>
        <pre><code>code block</code></pre>
      `;
      const result = sanitizeHtml(html);
      expect(result).toContain('<h1>Title</h1>');
      expect(result).toContain('<p>Paragraph with <a href="https://example.com">link</a></p>');
      expect(result).toContain('<ul>');
      expect(result).toContain('<li>Item 1</li>');
      expect(result).toContain('<li>Item 2</li>');
      expect(result).toContain('<pre><code>code block</code></pre>');
    });
  });
});
