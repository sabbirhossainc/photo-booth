import FeedList from "../components/feed/FeedList";
import ComposerPrompt from "../components/composer/ComposerPrompt";
import Seo from "../seo/Seo";
import { SITE_URL } from "../seo/site";
import { websiteJsonLd } from "../seo/seoCore";

const HomePage = () => (
  <div className="column md:py-4">
    <Seo path="/" jsonLd={websiteJsonLd(SITE_URL)} />
    <h1 className="sr-only">Home</h1>
    <div className="column-card min-h-[70dvh]">
      <ComposerPrompt />
      <FeedList />
    </div>
  </div>
);

export default HomePage;
