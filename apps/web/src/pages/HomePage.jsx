import { usePost } from "../hooks";
import PostsFeed from "../components/posts/PostsFeed";
import Loading from "../components/common/Loading";

const HomePage = () => {
  const { state } = usePost();

  if (state?.loading) {
    return <Loading text={"We are working..."} />;
  }

  return (
    <HomeContainer>
      <PostsFeed />
    </HomeContainer>
  );
};

export default HomePage;

const HomeContainer = ({ children }) => {
  return <div className="max-w-6xl mx-auto w-full py-10">{children}</div>;
};
