import { useState, useCallback, useRef, useEffect } from 'react';
import { fetchProjectMembers } from '../services/api';

export function useMentions(projectKey) {
  const [showMentionDropdown, setShowMentionDropdown] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [mentionResults, setMentionResults] = useState([]);
  const [mentionPosition, setMentionPosition] = useState({ top: 0, left: 0 });
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [mentionStartPosition, setMentionStartPosition] = useState(0);
  const [isLoadingMentions, setIsLoadingMentions] = useState(false);
  
  const debounceRef = useRef(null);
  const textareaRef = useRef(null);

  const extractMentionQuery = useCallback((text, cursorPos) => {
    const beforeCursor = text.slice(0, cursorPos);
    const atIndex = beforeCursor.lastIndexOf('@');
    
    if (atIndex === -1) {
      return { query: '', startPos: -1 };
    }
    
    const textAfterAt = beforeCursor.slice(atIndex + 1);
    if (textAfterAt.includes(' ')) {
      return { query: '', startPos: -1 };
    }
    
    return { query: textAfterAt, startPos: atIndex };
  }, []);

  const searchMembers = useCallback(async (query) => {
    if (!projectKey) return;
    
    setIsLoadingMentions(true);
    try {
      const members = await fetchProjectMembers(projectKey, query);
      setMentionResults(members);
      setSelectedIndex(0);
    } catch (error) {
      console.error('Error fetching project members:', error);
      setMentionResults([]);
    } finally {
      setIsLoadingMentions(false);
    }
  }, [projectKey]);

  const handleTextChange = useCallback((text, cursorPos, textarea) => {
    textareaRef.current = textarea;
    const { query, startPos } = extractMentionQuery(text, cursorPos);
    
    if (startPos === -1) {
      setShowMentionDropdown(false);
      setMentionQuery('');
      return;
    }
    
    setMentionQuery(query);
    setMentionStartPosition(startPos);
    
    const rect = textarea.getBoundingClientRect();
    setMentionPosition({
      top: rect.height + 5,
      left: 0
    });
    
    setShowMentionDropdown(true);
    
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    
    debounceRef.current = setTimeout(() => {
      searchMembers(query);
    }, 300);
  }, [extractMentionQuery, searchMembers]);

  const insertMention = useCallback((username) => {
    const textarea = textareaRef.current;
    if (!textarea) return '';
    
    const text = textarea.value;
    const cursorPos = textarea.selectionStart;
    
    const beforeCursor = text.slice(0, mentionStartPosition);
    const afterCursor = text.slice(cursorPos);
    
    const newText = `${beforeCursor}${username} ${afterCursor}`;
    const newCursorPos = mentionStartPosition + username.length + 1;
    
    setShowMentionDropdown(false);
    setMentionQuery('');
    setMentionResults([]);
    
    return { text: newText, cursorPos: newCursorPos };
  }, [mentionStartPosition]);

  const handleKeyDown = useCallback((e, currentText) => {
    if (!showMentionDropdown || mentionResults.length === 0) return false;
    
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev < mentionResults.length - 1 ? prev + 1 : 0
        );
        return true;
        
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev > 0 ? prev - 1 : mentionResults.length - 1
        );
        return true;
        
      case 'Enter':
        if (mentionResults[selectedIndex]) {
          e.preventDefault();
          return mentionResults[selectedIndex];
        }
        return false;
        
      case 'Escape':
        e.preventDefault();
        setShowMentionDropdown(false);
        setMentionQuery('');
        return true;
        
      case 'Tab':
        if (mentionResults[selectedIndex]) {
          e.preventDefault();
          return mentionResults[selectedIndex];
        }
        return false;
        
      default:
        return false;
    }
  }, [showMentionDropdown, mentionResults, selectedIndex]);

  const closeMentionDropdown = useCallback(() => {
    setShowMentionDropdown(false);
    setMentionQuery('');
    setMentionResults([]);
  }, []);

  const getCaretCoordinates = useCallback((textarea) => {
    if (!textarea) return { top: 0, left: 0 };
    
    const rect = textarea.getBoundingClientRect();
    return {
      top: rect.height + 5,
      left: 0
    };
  }, []);

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  return {
    showMentionDropdown,
    mentionQuery,
    mentionResults,
    mentionPosition,
    selectedIndex,
    isLoadingMentions,
    handleTextChange,
    insertMention,
    handleKeyDown,
    closeMentionDropdown,
    getCaretCoordinates,
    setSelectedIndex
  };
}
