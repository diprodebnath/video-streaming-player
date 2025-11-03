import Image from "next/image";
import FileUpload from "./components/FileUpload";
import { redirect } from "next/navigation";

export default function Home() {
  return (
    // menu
    <div>
      <div className="flex justify-center items-center gap-4">
        <a href="/watch" className="text-2xl font-bold text-green-500 mt-4">
          Watch
        </a>
      </div>
      <div className="font-sans grid grid-rows-[20px_1fr_20px] items-center justify-items-center min-h-screen p-8 pb-20 gap-16 sm:p-20">
        <main className="flex flex-col gap-[32px] row-start-2 items-center sm:items-start">
          <FileUpload />
        </main>
      </div>
    </div>
  );
}
