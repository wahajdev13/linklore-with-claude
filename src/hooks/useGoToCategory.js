import { useNavigate } from 'react-router-dom';

/**
 * Jump to the gallery with a category pre-selected. Uses the same router-state
 * protocol the footer has always used: `scrollToCategory` is consumed by
 * TemplateUniverse, which sets the filter and scrolls, and ScrollToTop stands
 * down when it sees that state.
 */
export default function useGoToCategory() {
  const navigate = useNavigate();

  return (category) => {
    navigate('/', { state: { scrollToCategory: category } });
  };
}
