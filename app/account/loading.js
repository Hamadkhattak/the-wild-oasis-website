import Spinner from "@/app/_components/Spinner";
// we can us loading.js file to implement streaming and show a loading indicator for a route segment
// suspense boundary in order to achieve a granular approach
export default function loading() {
  return <Spinner />;
}
