import { useNavigate, useLocation } from "react-router-dom";
import { smoothScrollTo } from "../utils/smoothScroll";

export default function useGoToSection() {
  const navigate = useNavigate();
  const location = useLocation();

  return (sectionId) => {
    if (location.pathname === "/") {
      smoothScrollTo(sectionId);
    } else {
      navigate("/", { state: { scrollTo: sectionId } });
    }
  };
}
