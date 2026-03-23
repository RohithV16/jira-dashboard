import React from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import { Loader2, Save, XCircle, Bold, Italic, Link as LinkIcon, Image as ImageIcon, List, ListOrdered, Heading1, Heading2 } from 'lucide-react';

export default function DescriptionEditor({ content, onSave, onCancel, isSaving }) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] }
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          rel: 'noopener noreferrer nofollow'
        }
      }),
      Image.configure({
        inline: true,
        allowBase64: true
      }),
      Placeholder.configure({
        placeholder: 'Add a description...'
      })
    ],
    content: content || '',
    editorProps: {
      attributes: {
        class: 'tiptap-editor-content'
      }
    }
  });

  if (!editor) {
    return null;
  }

  const handleSave = () => {
    const html = editor.getHTML();
    onSave(html);
  };

  const addLink = () => {
    const url = window.prompt('Enter URL:');
    if (url) {
      editor.chain().focus().setLink({ href: url }).run();
    }
  };

  const addImage = () => {
    const url = window.prompt('Enter image URL:');
    if (url) {
      editor.chain().focus().setImage({ src: url }).run();
    }
  };

  return (
    <div className="description-editor">
      <div className="editor-toolbar">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={editor.isActive('bold') ? 'toolbar-btn active' : 'toolbar-btn'}
          title="Bold"
        >
          <Bold size={16} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={editor.isActive('italic') ? 'toolbar-btn active' : 'toolbar-btn'}
          title="Italic"
        >
          <Italic size={16} />
        </button>
        <button
          type="button"
          onClick={addLink}
          className={editor.isActive('link') ? 'toolbar-btn active' : 'toolbar-btn'}
          title="Add Link"
        >
          <LinkIcon size={16} />
        </button>
        <button
          type="button"
          onClick={addImage}
          className="toolbar-btn"
          title="Add Image"
        >
          <ImageIcon size={16} />
        </button>
        <span className="toolbar-divider" />
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          className={editor.isActive('heading', { level: 1 }) ? 'toolbar-btn active' : 'toolbar-btn'}
          title="Heading 1"
        >
          <Heading1 size={16} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={editor.isActive('heading', { level: 2 }) ? 'toolbar-btn active' : 'toolbar-btn'}
          title="Heading 2"
        >
          <Heading2 size={16} />
        </button>
        <span className="toolbar-divider" />
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={editor.isActive('bulletList') ? 'toolbar-btn active' : 'toolbar-btn'}
          title="Bullet List"
        >
          <List size={16} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={editor.isActive('orderedList') ? 'toolbar-btn active' : 'toolbar-btn'}
          title="Numbered List"
        >
          <ListOrdered size={16} />
        </button>
      </div>
      
      <EditorContent editor={editor} />
      
      <div className="editor-actions">
        <button
          type="button"
          className="btn-primary btn-sm"
          onClick={handleSave}
          disabled={isSaving}
        >
          {isSaving ? (
            <>
              <Loader2 size={14} className="spinner" />
              Saving...
            </>
          ) : (
            <>
              <Save size={14} />
              Save
            </>
          )}
        </button>
        <button
          type="button"
          className="btn-secondary btn-sm"
          onClick={onCancel}
          disabled={isSaving}
        >
          <XCircle size={14} />
          Cancel
        </button>
      </div>
    </div>
  );
}