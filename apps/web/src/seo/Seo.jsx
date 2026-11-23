import { useLocation } from "react-router-dom";
import { SITE_URL } from "./site";
import { buildMeta, jsonLdString } from "./seoCore";

/**
 * A page's metadata: title, description, canonical URL, Open Graph, Twitter card
 * and optional structured data. React 19 moves <title>, <meta> and <link> into
 * <head> by itself, and they change when the route changes.
 *
 * Give it either `meta` (already built, e.g. by postMeta) or the plain fields.
 * Every page renders exactly one <Seo />.
 *
 * @param {Object} props
 * @param {ReturnType<typeof buildMeta>} [props.meta]
 * @param {Object} [props.jsonLd] - Structured data, shown only if it matches the visible page
 */
const Seo = ({ meta, jsonLd, ...fields }) => {
  const { pathname } = useLocation();
  const m = meta ?? buildMeta({ siteUrl: SITE_URL, path: pathname, ...fields });

  return (
    <>
      <title>{m.title}</title>
      <meta name="description" content={m.description} />
      {m.canonical && <link rel="canonical" href={m.canonical} />}
      {m.robots && <meta name="robots" content={m.robots} />}
      {m.og.map(([property, content]) => (
        <meta key={property} property={property} content={content} />
      ))}
      {m.twitter.map(([name, content]) => (
        <meta key={name} name={name} content={content} />
      ))}
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }} />}
    </>
  );
};

export default Seo;
