import { notFound } from "next/navigation";
import TalkingFaceTest from "./TalkingFaceTest";

export const metadata = { title: "Talking face test" };

// Only on your own computer: the live site answers "not found".
export default function TalkingFacePage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <TalkingFaceTest />;
}
