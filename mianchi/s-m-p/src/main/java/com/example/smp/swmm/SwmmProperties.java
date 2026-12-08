package com.example.smp.swmm;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "swmm")
public class SwmmProperties {
    private String binary;
    private String workdir;
    public String getBinary() { return binary; }
    public void setBinary(String binary) { this.binary = binary; }
    public String getWorkdir() { return workdir; }
    public void setWorkdir(String workdir) { this.workdir = workdir; }
}
