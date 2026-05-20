# Interactive 3D Model

An interactive, browser-based 3D modeling application built from scratch using WebGL and vanilla JavaScript. This project renders an interactive human model capable of hierarchical transformations and real-time animations.

## 🚀 Features

* **Hierarchical 3D Rendering:** Built using structured parent-child node relationships to accurately simulate human joint movements (e.g., shoulders, elbows, knees).
* **Real-Time Interactivity:** Seamlessly rotate, scale, and manipulate individual body segments or the entire model via user input.
* **Matrix Mathematics:** Powered by the lightweight `gl-matrix` library for high-performance vector and matrix operations.
* **Zero Dependencies:** Runs natively in any modern web browser without the need for heavy frameworks like Three.js.

## 🛠️ Tech Stack

* **HTML5 & CSS3:** For the canvas container and user interface controls.
* **JavaScript (ES6+):** Core logic for handling WebGL context, shaders, and animations.
* **WebGL:** Low-level graphics API used to render the 3D geometry.
* [gl-matrix](https://glmatrix.net/): Optimized Matrix and Vector library for smooth 3D computations.

## 📂 File Structure

* `index.html` - The entry point containing the WebGL canvas wrapper and UI elements.
* `human.js` - Main application script managing shader compilation, the scene graph, and interaction logic.
* `gl-matrix-min.js` - Minified utility library for handling 3D math operations.

## ⚡ Getting Started

Since this project relies completely on client-side web standards, you don't need to install any complex build tools. 

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/aqilahshahira/Interactive_3D_Model.git](https://github.com/aqilahshahira/Interactive_3D_Model.git)
2. **Open the project:**
   Simply double-click the index.html file to open it directly in your favorite modern browser (Chrome, Firefox, Edge, or Safari), or serve it locally using an extension like VS Code's Live Server.

***

### How to add this to your repository:
1. Click the green **"Add a README"** button visible on your GitHub repository page.
2. Copy and paste the block above into the file editor.
3. Scroll down and click **"Commit changes..."** to save it to your `main` branch.
   
