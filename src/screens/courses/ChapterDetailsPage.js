import { useParams, useNavigate } from "react-router-dom";
import "../../assets/styles/courses/chapterDetails.css";
import Navbar from "../../components/navBar"; // Ensure correct import

const ChapterDetailsPage = () => {
  const { language, chapter } = useParams();
  const navigate = useNavigate();

  return (
    <div>
      <Navbar /> {/* Navbar at the top */}
      <div className="chapter-details-container">
        <div 
          className="chapter-option"
          onClick={() => navigate(`/courses/${language}/${chapter}/content`)}
        >
          Lecture Content
        </div>
        <div 
          className="chapter-option"
          onClick={() => navigate(`/courses/${language}/${chapter}/exercises`)}
        >
          Exercises
        </div>
      </div>
    </div>
  );
};

export default ChapterDetailsPage;
