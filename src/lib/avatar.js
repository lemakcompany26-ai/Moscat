export function moscatAvatar(name = "MOSCAT User") {
  const seed = String(name || "MOSCAT User").trim() || "MOSCAT User";

  return "https://api.dicebear.com/9.x/avataaars/svg?seed=" +
    encodeURIComponent(seed) +
    "&backgroundColor=b6e3f4,c0aede,d1d4f9" +
    "&clothing=hoodie" +
    "&clothingColor=3c1f70,5e35b1,262e33" +
    "&accessories=prescription02,round" +
    "&top=shortHair,shortWaved,curly,frizzle";
}
