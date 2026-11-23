/**
 * index.html carries a default set of tags (between <!--seo:start--> and
 * <!--seo:end-->) for crawlers and previews that do not run JavaScript. Once the
 * app is running, each page declares its own tags, so the defaults are removed
 * to avoid two descriptions or two canonical links in <head>.
 *
 * @returns {number} How many nodes were removed
 */
export const removeStaticSeo = (head = document.head) => {
  const nodes = [...head.childNodes];
  const isMarker = (node, name) => node.nodeType === Node.COMMENT_NODE && node.data.trim() === name;
  const start = nodes.findIndex((node) => isMarker(node, "seo:start"));
  const end = nodes.findIndex((node) => isMarker(node, "seo:end"));
  if (start === -1 || end === -1 || end < start) return 0;

  const between = nodes.slice(start, end + 1);
  between.forEach((node) => node.remove());
  return between.length;
};
