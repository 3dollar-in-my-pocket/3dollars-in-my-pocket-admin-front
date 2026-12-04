import React from 'react';
import './App.css'
import './styles/layout.css'
import './styles/dashboard.css'
import './styles/page.css'
import './styles/form.css'
import './styles/push.css'
import {RouterProvider} from "react-router/dom";
import router from "./router/Router";
import {ConfirmProvider} from "./hooks/useConfirm";
import {ImageViewerProvider} from "./hooks/useImageViewer";

const App: React.FC = () => {
  return (
    <ConfirmProvider>
      <ImageViewerProvider>
        <RouterProvider router={router}/>
      </ImageViewerProvider>
    </ConfirmProvider>
  );
};

export default App;
