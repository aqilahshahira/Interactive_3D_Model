let gl;
let program;

const mat4 = glMatrix.mat4;
const vec3 = glMatrix.vec3;
const vec4 = glMatrix.vec4;

// 그래픽스 버퍼
let positionBuffer;
let normalBuffer;
let indexBuffer;

// 변환 행렬
let modelViewMatrix = mat4.create();
let projectionMatrix = mat4.create();
let mvMatrixStack = [];



let mouse = { x: 0, y: 0 };


let animationState = {
    theta: 0,
    walkAngle: 0,
    armSwingAngle: 0,
    bounceY: 0,
    isWalking: false,
    animationSpeed: 1.0,
    position: vec3.fromValues(0, 0, 0),
    facingAngle: 0,
    y: 0,
    velocityY: 0,
    isJumping: false,
    gravity: -0.01,
    jumpStrength: 0.15,
    lastActiveTime: performance.now(),
    isIdle: false
};

let isBlinking = false;
let blinkProgress = 0;
let blinkSpeed = 0.1;
let blinkDirection = -1; 

// 셰이더 uniform 위치
let modelViewMatrixLoc;
let projectionMatrixLoc;
let normalMatrixLoc;


// 카메라
let camera = {
    eye: vec3.fromValues(0, 0.5, 5),
    at: vec3.fromValues(0, 0, 0),
    up: vec3.fromValues(0, 1, 0),
    fov: Math.PI / 4,
    aspect: 1,
    near: 0.1,
    far: 100
};



let cameraAngleX = 0;
let cameraAngleY = 0; 
let cameraDistance = 10;

const cameraTarget = [0, 0, 0];

// 조명 
let lightPosition = vec4.fromValues(5.0, 10.0, 5.0, 0.0);
let lightAmbient = vec4.fromValues(0.3, 0.3, 0.3, 1.0);
let lightDiffuse = vec4.fromValues(1.0, 1.0, 1.0, 1.0);
let lightSpecular = vec4.fromValues(1.0, 1.0, 1.0, 1.0);


// 색설정
const skinColor = vec4.fromValues(0.87, 0.72, 0.53, 1.0);        // 살색
const shirtColor = vec4.fromValues(0.15, 0.67, 0.7, 1.0);      // 셔츠
const pantsColor = vec4.fromValues(0.17, 0.25, 0.6, 1.0);      // 바지
const beltColor = vec4.fromValues(0.12, 0.18, 0.45, 1.0);      // 허리 부분
const hairColor = vec4.fromValues(0.45, 0.32, 0.20, 1.0);      // 머리카락
const mouthColor = vec4.fromValues(0.55, 0.4, 0.3, 1.0);       // 입
const whiteColor = vec4.fromValues(1.0, 1.0, 1.0, 1.0);        // 흰자
const purpleColor = vec4.fromValues(0.3, 0.2, 0.8, 1.0);       // 눈동자



window.onload = function init() {
    const canvas = document.getElementById("gl-canvas");
    gl = canvas.getContext("webgl",  { alpha: true }) || canvas.getContext("experimental-webgl", { alpha: true });
    if (!gl) {
        alert("WebGL이 지원되지 않는 브라우저입니다");
        return;
    }
    
    gl.clearColor(0.0, 0.0, 0.0, 0.0); // 배경 투명하게
    gl.enable(gl.DEPTH_TEST);
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    gl.viewport(0, 0, canvas.width, canvas.height);
    camera.aspect = canvas.width / canvas.height;
    
    initShaders();
    
    initBuffers();
    
    animate();

    document.getElementById("speedSlider").oninput = (e) => {
        const val = parseFloat(e.target.value);
        animationState.animationSpeed = val;
        document.getElementById("speedValue").textContent = val.toFixed(1);
    };

    document.getElementById("lightSlider").oninput = (e) => {
        const val = parseFloat(e.target.value);
        const scaledDiffuse = vec4.fromValues(val, val, val, 1.0);
        gl.uniform4fv(gl.getUniformLocation( program, "lightDiffuse"), scaledDiffuse);
        document.getElementById("lightValue").textContent = val.toFixed(1);
    };


    document.getElementById("zoomSlider").oninput = (e) => {
        const val = parseFloat(e.target.value);
        camera.eye[2] = val;
        document.getElementById( "zoomValue").textContent = val.toFixed(1);
    };

};


function initShaders() {
    const vertexShaderSource = `
        attribute vec4 vPosition;
        attribute vec4 vNormal;
        
        uniform mat4 modelViewMatrix;
        uniform mat4 projectionMatrix;
        uniform mat4 normalMatrix;
        
        varying vec3 N, L, E;
        
        uniform vec4 lightPosition;
        void main() {
            vec3 pos = (modelViewMatrix * vPosition).xyz;
            

            // 법선 변환
            N = normalize((normalMatrix * vNormal).xyz);
            
            // 조명 방향
            L = normalize(lightPosition.xyz - pos);
            
            // 시선 방향
            E = -normalize(pos);
            
            gl_Position = projectionMatrix * modelViewMatrix * vPosition;
        }
    `;
    
    const fragmentShaderSource = `
        precision mediump float;
        
        varying vec3 N, L, E;
        
        uniform vec4 materialAmbient, materialDiffuse, materialSpecular;
        uniform vec4 lightAmbient, lightDiffuse, lightSpecular;
        uniform float shininess;
        
        void main() {
            vec3 N_normalized = normalize(N);
            vec3 L_normalized = normalize(L);
            vec3 E_normalized = normalize(E);
            
            vec3 H = normalize(L_normalized + E_normalized);

            vec4 ambient = materialAmbient * lightAmbient;
            
            float Kd = max(dot(N_normalized, L_normalized), 0.0);
            vec4 diffuse = Kd * materialDiffuse * lightDiffuse;
            
            float Ks = pow(max(dot(N_normalized, H), 0.0), shininess);
            vec4 specular = Ks * materialSpecular * lightSpecular;
            
            //최종 
            gl_FragColor = ambient + diffuse + specular;
            gl_FragColor.a = 1.0;
        }
    `;
    
    const vertexShader = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(vertexShader, vertexShaderSource);
    gl.compileShader(vertexShader);
    
    if (!gl.getShaderParameter(vertexShader, gl.COMPILE_STATUS)) {
        console.error("버텍스 컴파일 오류:", gl.getShaderInfoLog(vertexShader));
        return;
    }
    
    const fragmentShader = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fragmentShader, fragmentShaderSource);
    gl.compileShader(fragmentShader);
    
    if (!gl.getShaderParameter(fragmentShader, gl.COMPILE_STATUS)) {
        console.error("프래그먼트컴파일 오류:", gl.getShaderInfoLog(fragmentShader));
        return;
    }
    
    program = gl.createProgram();
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.error("셰이더 링크 오류:", gl.getProgramInfoLog(program));
        return;
    }
    
    gl.useProgram(program);
    
    program.vPosition = gl.getAttribLocation(program, "vPosition");
    program.vNormal = gl.getAttribLocation(program, "vNormal");
    
    modelViewMatrixLoc = gl.getUniformLocation(program, "modelViewMatrix");
    projectionMatrixLoc = gl.getUniformLocation(program, "projectionMatrix");
    normalMatrixLoc = gl.getUniformLocation(program, "normalMatrix");
    
    gl.uniform4fv(gl.getUniformLocation(program, "lightPosition"), lightPosition);
    gl.uniform4fv(gl.getUniformLocation(program, "lightAmbient"), lightAmbient);
    gl.uniform4fv(gl.getUniformLocation(program, "lightDiffuse"), lightDiffuse);
    gl.uniform4fv(gl.getUniformLocation(program, "lightSpecular"), lightSpecular);
    
    gl.uniform4fv(gl.getUniformLocation(program, "materialAmbient"), vec4.fromValues(0.2, 0.2, 0.6, 1.0));
    gl.uniform4fv(gl.getUniformLocation(program, "materialDiffuse"), vec4.fromValues(0.2, 0.2, 0.8, 1.0));
    gl.uniform4fv(gl.getUniformLocation(program, "materialSpecular"), vec4.fromValues(1.0, 1.0, 1.0, 1.0));
    gl.uniform1f(gl.getUniformLocation(program, "shininess"), 100.0);
}

// 큐브 버텍스
function createCube() {
    const vertices = [
        // 앞면
        -0.5, -0.5,  0.5,
         0.5, -0.5,  0.5,
         0.5,  0.5,  0.5,
        -0.5,  0.5,  0.5,
        
        // 뒷면
        -0.5, -0.5, -0.5,
        -0.5,  0.5, -0.5,
         0.5,  0.5, -0.5,
         0.5, -0.5, -0.5,
        
        // 윗면
        -0.5,  0.5, -0.5,
        -0.5,  0.5,  0.5,
         0.5,  0.5,  0.5,
         0.5,  0.5, -0.5,
        
        // 아랫면
        -0.5, -0.5, -0.5,
         0.5, -0.5, -0.5,
         0.5, -0.5,  0.5,
        -0.5, -0.5,  0.5,
        
        // 오른쪽
         0.5, -0.5, -0.5,
         0.5,  0.5, -0.5,
         0.5,  0.5,  0.5,
         0.5, -0.5,  0.5,
        
        // 왼쪽
        -0.5, -0.5, -0.5,
        -0.5, -0.5,  0.5,
        -0.5,  0.5,  0.5,
        -0.5,  0.5, -0.5
    ];
    
    const normals = [

        // 앞면
        0.0, 0.0, 1.0,
        0.0, 0.0, 1.0,
        0.0, 0.0, 1.0,
        0.0, 0.0, 1.0,
        
        // 뒷면
        0.0, 0.0, -1.0,
        0.0, 0.0, -1.0,
        0.0, 0.0, -1.0,
        0.0, 0.0, -1.0,
        
        // 윗면
        0.0, 1.0, 0.0,
        0.0, 1.0, 0.0,
        0.0, 1.0, 0.0,
        0.0, 1.0, 0.0,
        
        // 아랫면
        0.0, -1.0, 0.0,
        0.0, -1.0, 0.0,
        0.0, -1.0, 0.0,
        0.0, -1.0, 0.0,
        
        // 오른쪽
        1.0, 0.0, 0.0,
        1.0, 0.0, 0.0,
        1.0, 0.0, 0.0,
        1.0, 0.0, 0.0,
        
        // 왼쪽
        -1.0, 0.0, 0.0,
        -1.0, 0.0, 0.0,
        -1.0, 0.0, 0.0,
        -1.0, 0.0, 0.0
    ];
    
    const indices = [
        // 앞면
        0, 1, 2,
        0, 2, 3,
        
        // 뒷면
        4, 5, 6,
        4, 6, 7,
        
        // 윗면
        8, 9, 10,
        8, 10, 11,
        
        // 아랫면
        12, 13, 14,
        12, 14, 15,
        
        // 오른쪽
        16, 17, 18,
        16, 18, 19,
      
        
        // 왼쪽
        20, 21, 22,
        20, 22, 23
    ];
    
    return { vertices, normals, indices };
}



function initBuffers() {
    // 몸
    const cube = createCube();
    
    // 큐브 
    cube.positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, cube.positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(cube.vertices), gl.STATIC_DRAW);
    
    cube.normalBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, cube.normalBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(cube.normals), gl.STATIC_DRAW);
    
    cube.indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, cube.indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(cube.indices), gl.STATIC_DRAW);
    cube.indexCount = cube.indices.length;

    window.humanModel = { cube };
}

// 스택 관리 
function pushMatrix() {
    const newMatrix = mat4.clone(modelViewMatrix);
    mvMatrixStack.push(newMatrix);
}

function popMatrix() {
    if (mvMatrixStack.length === 0) {
        throw new Error("Matrix stack underflow");
    }
    modelViewMatrix = mvMatrixStack.pop();
}

function drawModel(model, color) {
    //현재 바인딩된거 저장
    const currentPositionBuffer = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
    
    //바인딩
    gl.uniform4fv(gl.getUniformLocation(program, "materialAmbient"), vec4.fromValues(color[0]*0.3, color[1]*0.3, color[2]*0.3, 1.0));
    gl.uniform4fv(gl.getUniformLocation(program, "materialDiffuse"), color);
    
    // 버텍스
    gl.bindBuffer(gl.ARRAY_BUFFER, model.positionBuffer);
    gl.enableVertexAttribArray(program.vPosition);
    gl.vertexAttribPointer(program.vPosition, 3, gl.FLOAT, false, 0, 0);
    
    // 법선
    gl.bindBuffer(gl.ARRAY_BUFFER, model.normalBuffer);
    gl.enableVertexAttribArray(program.vNormal);
    gl.vertexAttribPointer(program.vNormal, 3, gl.FLOAT, false, 0, 0);
    
    // 인덱스
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, model.indexBuffer);
    
  

    gl.uniformMatrix4fv(modelViewMatrixLoc, false, modelViewMatrix);
    
    // 법선행렬
    const normalMatrix = mat4.create();
    mat4.invert(normalMatrix, modelViewMatrix);
    mat4.transpose(normalMatrix, normalMatrix);
    gl.uniformMatrix4fv(normalMatrixLoc, false, normalMatrix);
    gl.drawElements(gl.TRIANGLES, model.indexCount, gl.UNSIGNED_SHORT, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, currentPositionBuffer)
}

// Animation Part
function animate() {
    animation();
    render();
    requestAnimationFrame(animate);
}

function animation() {
    const speed = animationState.animationSpeed;
    const now = performance.now();
    const idleTime = now - animationState.lastActiveTime;
    animationState.isIdle = idleTime > 3000;
    animationState.theta += 0.01 * speed;
    animationState.walkAngle += 0.1 * speed;
    animationState.armSwingAngle = Math.sin(animationState.theta * 2.0 * speed);
    animationState.bounceY = Math.abs(Math.sin(animationState.theta * 2.0 * speed)) * 0.5;
    
    // jump
    if (animationState.isJumping) {
        animationState.velocityY += animationState.gravity;
        animationState.y += animationState.velocityY;
    }
    
    // walk
    if (animationState.isWalking) {

        const step = 0.01 * speed;
        let direction = [0, 0, step];
        let rotationMatrix = mat4.create();
        mat4.rotateY(rotationMatrix, rotationMatrix, animationState.facingAngle);
        vec3.transformMat4(direction, direction, rotationMatrix);
        vec3.add(animationState.position, animationState.position, direction);
    }
    
    if (animationState.y <= 0) {
        animationState.y = 0;
        animationState.velocityY = 0;
        animationState.isJumping = false;
    }

    // 눈 깜빡임
    if (isBlinking) {
        blinkProgress += blinkDirection * blinkSpeed;
        blinkProgress = Math.max(0, Math.min(1, blinkProgress));
        
        if (blinkProgress === 0) {
            blinkDirection = 1;  // eye opening
        } else if (blinkProgress === 1) {
            isBlinking = false;  
            blinkDirection = -1;
        }
    } else {
        if (Math.random() < 0.01) {
            isBlinking = true;
            blinkProgress = 1;
            blinkDirection = -1;
        }
    }
}

window.addEventListener("keydown", (e) => {
     if (e.key === "Enter") {
            animationState.isWalking = !animationState.isWalking; 
            animationState.lastActiveTime = performance.now();
     }
     if (e.key === "ArrowLeft") {
            animationState.facingAngle += 0.05;
     }
     if (e.key === "ArrowRight") {
            animationState.facingAngle -= 0.05;
      }
     if (e.key === "ArrowDown") {
            animationState.facingAngle += Math.PI;
     }
     if (e.key === "ArrowUp" && !animationState.isJumping) {
            animationState.velocityY = animationState.jumpStrength;
            animationState.isJumping = true;
     }
     animationState.lastActiveTime = performance.now();
});

window.addEventListener("mousemove", (e) => {
    const canvas = e.target; 
    const rect = canvas.getBoundingClientRect();

    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = (((e.clientY - rect.top) / rect.height) * 2 - 1);
    
    animationState.lookAngleX = mouse.x * 0.3;
    animationState.lookAngleY = mouse.y * 0.3;
    



    lightPosition[0] = mouse.x * 10;
    lightPosition[1] = (1.0 - mouse.y) * 5 + 2.0;
    lightPosition[2] = 5.0;
    if (gl && program) {
        gl.uniform4fv(gl.getUniformLocation(program, "lightPosition"), lightPosition);
    }
    
    animationState.lastActiveTime = performance.now();
});

window.addEventListener("resize", () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    gl.viewport(0, 0, canvas.width, canvas.height);
    camera.aspect = canvas.width / canvas.height;
});



// 렌더링 
function render() {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    
    mat4.perspective(projectionMatrix, camera.fov, camera.aspect, camera.near, camera.far);
    gl.uniformMatrix4fv(projectionMatrixLoc, false, projectionMatrix);
    
    
    mat4.identity(modelViewMatrix);
    
    mat4.lookAt(modelViewMatrix, camera.eye, camera.at, camera.up);
    
    drawHuman();

    pushMatrix();
    mat4.translate(modelViewMatrix, modelViewMatrix, [lightPosition[0], lightPosition[1], lightPosition[2]]);
    mat4.scale(modelViewMatrix, modelViewMatrix, [0.1, 0.1, 0.1]);
    drawModel(window.humanModel.cube, vec4.fromValues(1.0, 1.0, 0.0, 1.0)); // yellow
    popMatrix();

}

function drawHuman() {
    const legSwing = animationState.isWalking ? Math.sin(animationState.walkAngle) * 0.2 : 0;
    const armSwing = animationState.isWalking ? Math.sin(animationState.theta * 2.0) * 0.5 : 0;
    const cube = window.humanModel.cube;
    const breathing = animationState.isIdle ? Math.sin(animationState.theta * 2.0) * 0.02 : 0;
    const idleBlink = animationState.isIdle && Math.floor(animationState.theta * 3) % 50 === 0;
    const stretch = animationState.isIdle ? Math.sin(animationState.theta) * 0.5 : 0;

    
    // 전체 이동
    pushMatrix();
    mat4.translate(modelViewMatrix, modelViewMatrix, [animationState.position[0],animationState.y, animationState.position[2]]);
    mat4.rotateY(modelViewMatrix, modelViewMatrix, animationState.facingAngle);
    mat4.scale(modelViewMatrix, modelViewMatrix, [0.7, 0.7, 0.7]); // 전체 크기 조정
    
    // torso
    pushMatrix();
    mat4.translate(modelViewMatrix, modelViewMatrix, [0, 0.25, 0]);
    mat4.scale(modelViewMatrix, modelViewMatrix, [0.8 + breathing, 0.85 + breathing, 0.4]);
    drawModel(cube, shirtColor); 
    
    // 머리 
    pushMatrix();
    mat4.translate(modelViewMatrix, modelViewMatrix, [0, 1.0, 0]);
    mat4.rotateY(modelViewMatrix, modelViewMatrix, animationState.lookAngleX);
    mat4.rotateX(modelViewMatrix, modelViewMatrix, animationState.lookAngleY);
    mat4.scale(modelViewMatrix, modelViewMatrix, [0.8/0.8, 0.85/0.85, 0.75/0.4]);
    drawModel(cube, skinColor); 
    
    // 헤어
    pushMatrix();
    mat4.translate(modelViewMatrix, modelViewMatrix, [0, 0.45, 0]);
    mat4.scale(modelViewMatrix, modelViewMatrix, [1.05, 0.3, 1.05]); 
    drawModel(cube, hairColor);
    popMatrix();
    
    // 왼구렛나루
    pushMatrix();
    mat4.translate(modelViewMatrix, modelViewMatrix, [-0.51, 0.1, 0.2]);
    mat4.scale(modelViewMatrix, modelViewMatrix, [0.1, 0.4, 0.3]); // Z 방향 두께 증가
    drawModel(cube, hairColor);
    popMatrix();
    
    // 오른쪽 구렛나루
    pushMatrix();
    mat4.translate(modelViewMatrix, modelViewMatrix, [0.51, 0.1, 0.2]);
    mat4.scale(modelViewMatrix, modelViewMatrix, [0.1, 0.4, 0.3]);
    drawModel(cube, hairColor);
    popMatrix();
    
    // 수염
    pushMatrix();
    mat4.translate(modelViewMatrix, modelViewMatrix, [0, -0.25, 0.05]);
    mat4.scale(modelViewMatrix, modelViewMatrix, [0.9, 0.15, 0.5]);
    drawModel(cube, mouthColor);
    popMatrix();
    
    
    //눈
    pushMatrix();
    mat4.translate(modelViewMatrix, modelViewMatrix, [-0.3, 0.05, 0.51]);
    mat4.scale(modelViewMatrix, modelViewMatrix, [0.15, 0.15, 0.01]);
    drawModel(cube, whiteColor);
    popMatrix();
    
    if (!idleBlink) {
        let eyeScaleY =  blinkProgress;  

        pushMatrix();
        mat4.translate(modelViewMatrix, modelViewMatrix, [-0.15, 0.05, 0.51]);
        mat4.rotateY(modelViewMatrix, modelViewMatrix, animationState.lookAngleX);
        mat4.rotateX(modelViewMatrix, modelViewMatrix, animationState.lookAngleY);
        mat4.scale(modelViewMatrix, modelViewMatrix, [0.15, 0.15 * eyeScaleY, 0.01]);
        drawModel(cube, purpleColor);
        popMatrix();


        pushMatrix();
        mat4.translate(modelViewMatrix, modelViewMatrix, [0.15, 0.05, 0.51]);
        mat4.rotateY(modelViewMatrix, modelViewMatrix, animationState.lookAngleX);
        mat4.rotateX(modelViewMatrix, modelViewMatrix, animationState.lookAngleY);
        mat4.scale(modelViewMatrix, modelViewMatrix, [0.15, 0.15 * eyeScaleY, 0.01]);
        drawModel(cube, purpleColor);
        popMatrix();
    }
    
    pushMatrix();
    mat4.translate(modelViewMatrix, modelViewMatrix, [0.3, 0.05, 0.51]);
    mat4.scale(modelViewMatrix, modelViewMatrix, [0.15, 0.15, 0.01]);
    drawModel(cube, whiteColor);
    popMatrix();
    
    // 입
    pushMatrix();
    mat4.translate(modelViewMatrix, modelViewMatrix, [0, -0.15, 0.51]);
    mat4.scale(modelViewMatrix, modelViewMatrix, [0.3, 0.15, 0.01]); 
    drawModel(cube, mouthColor);
    popMatrix();
    
    popMatrix(); // 머리 끝
    
    // 오른팔
    pushMatrix();
    mat4.translate(modelViewMatrix, modelViewMatrix, [0.65, 0, 0]); 
    mat4.rotateX(modelViewMatrix, modelViewMatrix, armSwing);
    mat4.scale(modelViewMatrix, modelViewMatrix, [0.25/0.8, 0.8/0.75, 0.25/0.4]);
    
    // 블록 상하반으로 나누어 색 다르게
    pushMatrix();
    mat4.scale(modelViewMatrix, modelViewMatrix, [1.0, 0.5, 1.0]); // 상완
    mat4.translate(modelViewMatrix, modelViewMatrix, [0, 0.5, 0]); 
    drawModel(cube, shirtColor); 
    popMatrix();
    
    pushMatrix();
    mat4.scale(modelViewMatrix, modelViewMatrix, [1.0, 0.5, 1.0]); // 하완
    mat4.translate(modelViewMatrix, modelViewMatrix, [0, -0.5, 0]); 
    drawModel(cube, skinColor); 
    popMatrix();
    
    popMatrix(); // 오른팔 끝
    
    // 왼팔
    pushMatrix();
    mat4.translate(modelViewMatrix, modelViewMatrix, [-0.65, 0, 0]); 
    let leftArmAngle = -armSwing;
    if (animationState.isIdle) {
        leftArmAngle = -Math.sin(animationState.theta * 1.5) * 0.2 - 0.5; 
    }
    mat4.rotateX(modelViewMatrix, modelViewMatrix, leftArmAngle);
    mat4.scale(modelViewMatrix, modelViewMatrix, [0.25/0.8, 0.8/0.75, 0.25/0.4]); 
    
    // 블록 상하반으로 나누어 색상 적용
    pushMatrix();
    mat4.scale(modelViewMatrix, modelViewMatrix, [1.0, 0.5, 1.0]); // 상완
    mat4.translate(modelViewMatrix, modelViewMatrix, [0, 0.5, 0]); 
    drawModel(cube, shirtColor); 
    popMatrix();
    
    pushMatrix();
    mat4.scale(modelViewMatrix, modelViewMatrix, [1.0, 0.5, 1.0]); // 하완
    mat4.translate(modelViewMatrix, modelViewMatrix, [0, -0.5, 0]); 
    drawModel(cube, skinColor); 
    popMatrix();
    
    popMatrix(); // 왼팔 끝
    
    // 벨트
    pushMatrix();
    mat4.translate(modelViewMatrix, modelViewMatrix, [0, -0.45, 0]);
    mat4.scale(modelViewMatrix, modelViewMatrix, [0.82/0.8, 0.1/0.75, 0.42/0.4]); // 몸통 스케일 고려한 조정
    drawModel(cube, beltColor); 
    popMatrix();
    
    // 바지 
    pushMatrix();
    mat4.translate(modelViewMatrix, modelViewMatrix, [0, -0.6, 0]); // 몸통에 더 붙임
    mat4.scale(modelViewMatrix, modelViewMatrix, [0.78/0.8, 0.45/0.85, 0.41/0.4]);
    drawModel(cube, pantsColor); 
    
    // 오른다리
    pushMatrix();
    mat4.translate(modelViewMatrix, modelViewMatrix, [0.2, -0.8, 0]);
    mat4.rotateX(modelViewMatrix, modelViewMatrix, legSwing);
    mat4.scale(modelViewMatrix, modelViewMatrix, [0.38/0.81, 1.0/0.4, 0.38/0.41]); 
    drawModel(cube, pantsColor); 
    popMatrix(); 
    
    // 왼다리
    pushMatrix();
    mat4.translate(modelViewMatrix, modelViewMatrix, [-0.2, -0.8, 0]);
    mat4.rotateX(modelViewMatrix, modelViewMatrix, -legSwing);
    mat4.scale(modelViewMatrix, modelViewMatrix, [0.38/0.81, 1.0/0.4, 0.38/0.41]); 
    drawModel(cube, pantsColor);
    popMatrix(); 
    
    popMatrix(); // 바지 끝
    
    popMatrix(); // 몸통 끝
    
    popMatrix(); // 전체 끝
} 