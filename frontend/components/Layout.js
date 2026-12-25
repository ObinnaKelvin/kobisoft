import style from "@/styles/layout.module.css";

//components
import Nav from '../components/Nav'
import Header from '../components/Header'


const Layout = ({children}) => {
  return ( 
    // <div className={`page bg-site  text-black` }>
    <div className={style.bgsite}>
      {/* <TopLeftImg /> */}
      <Nav />
      <Header />
      {children}
    </div>

  );
};

export default Layout;