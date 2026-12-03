import { useParams } from "react-router-dom";
import ChapterCard from "../../components/courses/chapter.js";
import "../../assets/styles/courses/chaptersPage.css"; 
import Navbar from "../../components/navBar.js";

const chaptersData = {
  Python: [
    { title: "Introduction", locked: false },
    { title: "Loops", locked: false },
    { title: "Functions", locked: true },
    { title: "Introduction", locked: false },
    { title: "Loops", locked: false },
    { title: "Functions", locked: true }
  ],
  JavaScript: [
    { title: "Basics", locked: false },
    { title: "DOM Manipulation", locked: true },
    { title: "ES6", locked: true },
    { title: "Syntax", locked: false },
    { title: "OOP", locked: true },
    { title: "STL", locked: true },
    { title: "Introduction", locked: false },
    { title: "Loops", locked: false },
    { title: "Functions", locked: true },
    { title: "Basics", locked: false },
    { title: "DOM Manipulation", locked: true },
    { title: "ES6", locked: true },
    { title: "Syntax", locked: false },
    { title: "OOP", locked: true },
    { title: "STL", locked: true },
    { title: "Introduction", locked: false },
    { title: "Loops", locked: false },
    { title: "Functions", locked: true },
    { title: "STL", locked: true },
    { title: "Introduction", locked: false },
    { title: "Loops", locked: false },
    { title: "Functions", locked: true }
  ],
  Cpp: [
    { title: "Syntax", locked: false },
    { title: "OOP", locked: true },
    { title: "STL", locked: true }
  ]
};

const ChaptersPage = () => {
  const { language } = useParams();
  const chapters = chaptersData[language] || [];

  return (
    <div>
      <Navbar />  {/* ✅ Navbar at the top */}
      <div className="chapters-container">
        <div className="chapters-page">
          {chapters.map((chapter, index) => (
            <ChapterCard key={index} title={chapter.title} locked={chapter.locked} />
          ))}
        </div>
      </div>
    </div>
  );
};

export default ChaptersPage;
