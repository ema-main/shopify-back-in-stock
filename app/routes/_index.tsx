import type { LoaderFunctionArgs } from "@remix-run/node";
import { redirect } from "@remix-run/node";

export async function loader({ request }: LoaderFunctionArgs) {
  // Redirect to admin dashboard
  return redirect("/app");
}

export default function Index() {
  return null;
}
