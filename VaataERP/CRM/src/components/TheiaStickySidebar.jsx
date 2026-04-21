export function enableStickySidebar(sidebarElement, containerElement, topSpacing = 0, bottomSpacing = 0) {
    const handleScroll = () => {
      if (!sidebarElement || !containerElement) return;
  
      const sidebarHeight = sidebarElement.offsetHeight;
      const containerTop = containerElement.offsetTop;
      const containerHeight = containerElement.offsetHeight;
  
      const scrollTop = window.scrollY || window.pageYOffset;
      const windowHeight = window.innerHeight;
  
      const stickyTop = scrollTop + topSpacing;
      const stickyBottom = scrollTop + windowHeight - bottomSpacing;
  
      const offsetBottom = containerTop + containerHeight;
  
      if (stickyTop > containerTop && stickyBottom < offsetBottom) {
        sidebarElement.style.position = "fixed";
        sidebarElement.style.top = `${topSpacing}px`;
        sidebarElement.style.width = `${containerElement.offsetWidth}px`;
      } else if (stickyBottom >= offsetBottom) {
        sidebarElement.style.position = "absolute";
        sidebarElement.style.top = `${containerHeight - sidebarHeight - bottomSpacing}px`;
        sidebarElement.style.width = `${containerElement.offsetWidth}px`;
      } else {
        sidebarElement.style.position = "static";
        sidebarElement.style.top = "auto";
        sidebarElement.style.width = "auto";
      }
    };
  
    // Initial call and event listeners
    handleScroll();
    window.addEventListener("scroll", handleScroll);
    window.addEventListener("resize", handleScroll);
  
    // Cleanup function
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }
  