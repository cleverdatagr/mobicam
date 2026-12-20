function o(r) {
  if (!r || typeof r != "string")
    return null;
  const n = r.trim();
  if (!n)
    return null;
  try {
    const t = new URL(n);
    if (t.protocol !== "http:" && t.protocol !== "https:" || !t.hostname)
      return null;
    const e = {};
    return t.searchParams.forEach((l, s) => {
      e[s] = l;
    }), {
      isUrl: !0,
      type: "url",
      url: t.toString(),
      raw: n,
      protocol: t.protocol,
      origin: t.origin,
      hostname: t.hostname,
      port: t.port || "",
      pathname: t.pathname,
      search: t.search,
      query: e,
      hash: t.hash
    };
  } catch (t) {
    return null;
  }
}
function u(r) {
  return !!o(r);
}
function a(r) {
  if (!r || typeof r != "string")
    return {
      isUrl: !1,
      type: "text",
      url: null,
      text: "",
      raw: ""
    };
  const n = o(r);
  if (n)
    return n;
  const t = r.trim();
  return {
    isUrl: !1,
    type: "text",
    url: null,
    text: t,
    raw: t
  };
}
export {
  a,
  u as i,
  o as p
};
