import { ToastContainer } from "react-toastify";
import ProductsPage from "./pages/ProductsPage";

function App() {
  return (
    <>
      <ProductsPage />
      <ToastContainer position="bottom-right" theme="dark" />
    </>
  );
}

export default App;
